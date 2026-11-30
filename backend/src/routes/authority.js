import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const hallId = req.user.hall_id; 
    const [rows] = await pool.query(
      "SELECT status, COUNT(*) AS count FROM complaints WHERE hall_id = ? GROUP BY status",
      [hallId]
    );
    let counts = { total: 0, pending: 0, inProgress: 0, resolved: 0 };
    rows.forEach(row => {
      const count = Number(row.count);
      counts.total += count;
      if (row.status === 'Pending') counts.pending += count;
      if (['Assigned', 'In Progress'].includes(row.status)) counts.inProgress += count;
      if (row.status === 'Resolved') counts.resolved += count;
    });
    res.json({ counts });
  })
);

router.get(
  "/complaints",
  async (req, res) => {
    try {
      const hallId = req.user.hall_id;
      console.log("Hall ID:", hallId); 

      const [rows] = await pool.query(
        `SELECT c.*, u.full_name AS student_name 
         FROM complaints c 
         LEFT JOIN users u ON c.student_id = u.id 
         WHERE c.hall_id = ? 
         ORDER BY c.created_at DESC`,
        [hallId]
      );
      res.json(rows);
    } catch (error) {
    
      console.error("DATABASE ERROR:", error.message); 
      res.status(500).json({ message: error.message });
    }
  }
);


router.get(
  "/staff",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT id, full_name, phone, designation FROM users WHERE role = 'Maintenance Staff' AND status = 'Active'"
    );
    res.json(rows);
  })
);

router.get(
  "/complaints/:id",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT c.*, u.full_name AS student_name, u.phone AS student_phone
       FROM complaints c 
       LEFT JOIN users u ON c.student_id = u.id 
       WHERE c.id = ? AND c.hall_id = ?`,
      [req.params.id, req.user.hall_id]
    );

    if (rows.length === 0) {
      throw new HttpError(404, "Complaint not found.");
    }
    res.json(rows[0]);
  })
);

router.patch(
  "/complaints/:id/assign",
  asyncHandler(async (req, res) => {
    try {
      const { staffId, instructions, expectedCompletion } = req.body;
      
    
      console.log("Assigning:", { staffId, instructions, expectedCompletion, complaintId: req.params.id });

      await pool.query(
        `UPDATE complaints 
         SET assigned_staff_id = ?, assignment_instructions = ?, expected_completion = ?, status = 'Assigned' 
         WHERE id = ? AND hall_id = ?`,
        [staffId, instructions, expectedCompletion, req.params.id, req.user.hall_id]
      );
      
      res.json({ message: "Work assigned successfully" });
    } catch (error) {
      console.error("ASSIGN ERROR:", error.message);
      res.status(500).json({ message: error.message });
    }
  })
);

export default router;