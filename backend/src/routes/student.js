import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

const router = Router();

// ১. স্টুডেন্টের ড্যাশবোর্ড ডেটা (কমপ্লেইন কাউন্ট)
router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const studentId = req.user.id;
    
    const [rows] = await pool.query(
      "SELECT status, COUNT(*) AS count FROM complaints WHERE student_id = ? GROUP BY status",
      [studentId]
    );

    let counts = { total: 0, pending: 0, inProgress: 0, resolved: 0, closed: 0, reopened: 0 };
    
    rows.forEach(row => {
      const count = Number(row.count);
      counts.total += count;
      if (row.status === 'Pending') counts.pending += count;
      if (['Assigned', 'In Progress'].includes(row.status)) counts.inProgress += count;
      if (row.status === 'Resolved') counts.resolved += count;
      if (row.status === 'Closed') counts.closed += count;
      if (row.status === 'Reopened') counts.reopened += count;
    });

    res.json({ counts });
  })
);

// ২. নিজের সব কমপ্লেইন দেখা
router.get(
  "/complaints",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM complaints WHERE student_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json(rows);
  })
);

// ৩. নতুন কমপ্লেইন সাবমিট করা
router.post(
  "/complaints",
  asyncHandler(async (req, res) => {
    const { title, category, priority, description } = req.body;
    
    if (!title || !category || !description) {
      throw new HttpError(400, "Title, category and description are required.");
    }

    // ইউনিক কমপ্লেইন কোড জেনারেট করা (মিলিসেকেন্ড বেইজড)
    const code = `CMP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

    const [result] = await pool.query(
      `INSERT INTO complaints 
      (complaint_code, title, category, priority, status, hall_id, student_id) 
      VALUES (?, ?, ?, ?, 'Pending', ?, ?)`,
      [code, title, category, priority || 'Medium', req.user.hall_id, req.user.id]
    );

    res.status(201).json({ message: "Complaint submitted successfully", id: result.insertId, code: code });
  })
);

// ৪. একটি নির্দিষ্ট কমপ্লেইনের বিস্তারিত দেখা (View Details)
router.get(
  "/complaints/:id",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM complaints WHERE id = ? AND student_id = ?",
      [req.params.id, req.user.id]
    );
    
    if (rows.length === 0) {
      throw new HttpError(404, "Complaint not found.");
    }
    
    res.json(rows[0]);
  })
);

export default router;