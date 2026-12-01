import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import { notifyUser, notifyHallAuthorities } from "../utils/notify.js";

const router = Router();


router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const staffId = req.user.id;
    const [rows] = await pool.query(
      "SELECT status, COUNT(*) AS count FROM complaints WHERE assigned_staff_id = ? GROUP BY status",
      [staffId]
    );

    let counts = { total: 0, assigned: 0, inProgress: 0, completed: 0 };
    rows.forEach(row => {
      const count = Number(row.count);
      counts.total += count;
      if (row.status === 'Assigned') counts.assigned += count;
      if (row.status === 'In Progress') counts.inProgress += count;
      if (['Resolved', 'Closed'].includes(row.status)) counts.completed += count;
    });

    res.json({ counts });
  })
);
router.get(
  "/tasks",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT c.*, u.full_name AS student_name, u.phone AS student_phone, h.name AS hall_name
       FROM complaints c 
       JOIN users u ON c.student_id = u.id 
       JOIN halls h ON c.hall_id = h.id
       WHERE c.assigned_staff_id = ? 
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  })
);

router.get(
  "/tasks/:id",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT c.*, u.full_name AS student_name, u.phone AS student_phone, h.name AS hall_name
       FROM complaints c 
       JOIN users u ON c.student_id = u.id 
       JOIN halls h ON c.hall_id = h.id
       WHERE c.id = ? AND c.assigned_staff_id = ?`,
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: "Task not found." });
    res.json(rows[0]);
  })
);


router.patch(
  "/tasks/:id/status",
  asyncHandler(async (req, res) => {
    const { status, notes } = req.body;

    const [rows] = await pool.query(
      "SELECT * FROM complaints WHERE id = ? AND assigned_staff_id = ?",
      [req.params.id, req.user.id]
    );
    const complaint = rows[0];
    if (!complaint) return res.status(404).json({ message: "Task not found." });

    if (status === "Resolved") {
      await pool.query(
        "UPDATE complaints SET status = ?, completion_notes = ?, resolved_at = UTC_TIMESTAMP() WHERE id = ?",
        [status, notes, complaint.id]
      );
    } else {
      await pool.query("UPDATE complaints SET status = ? WHERE id = ?", [status, complaint.id]);
    }

    if (status !== complaint.status) {
      const label = `"${complaint.title}" (${complaint.complaint_code})`;

      if (status === "In Progress") {
        await notifyUser(complaint.student_id, {
          type: "progress",
          title: "Work started on your complaint",
          message: `${req.user.full_name} started working on ${label}.`,
          complaintId: complaint.id,
        });
      }

      if (status === "Resolved") {
        await notifyUser(complaint.student_id, {
          type: "resolved",
          title: "Your complaint was resolved",
          message: `${req.user.full_name} marked ${label} as resolved.`,
          complaintId: complaint.id,
        });
        await notifyHallAuthorities(complaint.hall_id, {
          type: "verification",
          title: "Work completed - verification needed",
          message: `${req.user.full_name} completed ${label}.`,
          complaintId: complaint.id,
        });
      }
    }

    res.json({ message: "Task status updated successfully" });
  })
);

export default router;
