import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

/** GET /notifications  -> logged-in user er nijer notification (notun age) */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT id, type, title, message, complaint_id, is_read, created_at
       FROM user_notifications WHERE user_id = ?
       ORDER BY created_at DESC, id DESC LIMIT 100`,
      [req.user.id]
    );
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        type: r.type,
        title: r.title,
        message: r.message,
        timestamp: r.created_at,
        read: !!r.is_read,
        relatedComplaintId: r.complaint_id,
      }))
    );
  })
);

// /read-all age rakhte hobe, na hole ":id" hishebe dhore nibe
router.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    await pool.query("UPDATE user_notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0", [req.user.id]);
    res.status(204).end();
  })
);

router.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    await pool.query("UPDATE user_notifications SET is_read = 1 WHERE id = ? AND user_id = ?", [
      req.params.id,
      req.user.id,
    ]);
    res.status(204).end();
  })
);

export default router;
