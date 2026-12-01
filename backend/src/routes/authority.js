import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { notifyUser } from "../utils/notify.js";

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

// Assign / reassign: Student + notun Staff (+ ager Staff reassign hole) notification pabe
router.patch(
  "/complaints/:id/assign",
  asyncHandler(async (req, res) => {
    const { staffId, instructions, expectedCompletion } = req.body;
    if (!staffId) throw new HttpError(400, "Please select a staff member.");

    const [complaints] = await pool.query(
      "SELECT * FROM complaints WHERE id = ? AND hall_id = ?",
      [req.params.id, req.user.hall_id]
    );
    const complaint = complaints[0];
    if (!complaint) throw new HttpError(404, "Complaint not found.");
    if (!["Pending", "Assigned", "Reopened"].includes(complaint.status)) {
      throw new HttpError(400, `A ${complaint.status} complaint can't be assigned.`);
    }

    const [staffRows] = await pool.query(
      "SELECT id, full_name FROM users WHERE id = ? AND role = 'Maintenance Staff' AND status = 'Active'",
      [staffId]
    );
    const staff = staffRows[0];
    if (!staff) throw new HttpError(400, "Selected staff member is not available.");

    await pool.query(
      `UPDATE complaints
       SET assigned_staff_id = ?, assignment_instructions = ?, expected_completion = ?, status = 'Assigned'
       WHERE id = ?`,
      [staff.id, instructions || null, expectedCompletion || null, complaint.id]
    );

    const code = complaint.complaint_code;
    const due = expectedCompletion ? ` Expected completion: ${String(expectedCompletion).split("T")[0]}.` : "";

    // 1) Student ke: kon staff assign hoilo
    await notifyUser(complaint.student_id, {
      type: "assigned",
      title: "Staff assigned to your complaint",
      message: `${req.user.full_name} assigned ${staff.full_name} to "${complaint.title}" (${code}).`,
      complaintId: complaint.id,
    });

    // 2) Staff ke: ki kaj
    await notifyUser(staff.id, {
      type: "newTask",
      title: "New work order assigned",
      message:
        `You have been assigned "${complaint.title}" (${code}, ${complaint.priority} priority).` +
        `${due}${instructions ? ` Instructions: ${instructions}` : ""}`,
      complaintId: complaint.id,
    });

    // 3) Reassign hole ager staff ke janiye dao
    if (complaint.assigned_staff_id && complaint.assigned_staff_id !== staff.id) {
      await notifyUser(complaint.assigned_staff_id, {
        type: "taskRemoved",
        title: "Work order reassigned",
        message: `"${complaint.title}" (${code}) was reassigned to another staff member.`,
        complaintId: complaint.id,
      });
    }

    res.json({ message: "Work assigned successfully" });
  })
);

// Reject: Student reason shoho notification pabe
router.patch(
  "/complaints/:id/reject",
  asyncHandler(async (req, res) => {
    const reason = String(req.body.reason || "").trim();
    if (!reason) throw new HttpError(400, "Please provide a reason for rejection.");

    const [complaints] = await pool.query(
      "SELECT * FROM complaints WHERE id = ? AND hall_id = ?",
      [req.params.id, req.user.hall_id]
    );
    const complaint = complaints[0];
    if (!complaint) throw new HttpError(404, "Complaint not found.");
    if (complaint.status !== "Pending") {
      throw new HttpError(400, "Only pending complaints can be rejected.");
    }

    await pool.query(
      "UPDATE complaints SET status = 'Rejected', rejection_reason = ? WHERE id = ?",
      [reason.slice(0, 500), complaint.id]
    );

    await notifyUser(complaint.student_id, {
      type: "rejected",
      title: "Your complaint was rejected",
      message: `"${complaint.title}" (${complaint.complaint_code}) was rejected. Reason: ${reason}`,
      complaintId: complaint.id,
    });

    res.json({ message: "Complaint rejected" });
  })
);

export default router;
