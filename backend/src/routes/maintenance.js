import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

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
    try {
      const { status, notes } = req.body;
      
      let query = "UPDATE complaints SET status = ? WHERE id = ? AND assigned_staff_id = ?";
      let params = [status, req.params.id, req.user.id];

      if (status === 'Resolved') {
        query = "UPDATE complaints SET status = ?, completion_notes = ?, resolved_at = UTC_TIMESTAMP() WHERE id = ? AND assigned_staff_id = ?";
        params = [status, notes, req.params.id, req.user.id];
      }

      await pool.query(query, params);
      res.json({ message: "Task status updated successfully" });
    } catch (error) {
      console.error("UPDATE TASK ERROR:", error.message);
      res.status(500).json({ message: error.message });
    }
  })
);

export default router;