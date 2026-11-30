import { Router } from "express";
import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";

const router = Router();

/** GET /admin/notifications   Response: Notification[] (notun age) */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query("SELECT * FROM admin_notifications ORDER BY timestamp DESC, id DESC LIMIT 200");
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        type: r.type,
        title: r.title,
        message: r.message,
        timestamp: r.timestamp,
        read: !!r.is_read,
      }))
    );
  })
);

/** PATCH /admin/notifications/read-all  -> 204 */
router.patch(
  "/read-all",
  asyncHandler(async (_req, res) => {
    await pool.query("UPDATE admin_notifications SET is_read = 1 WHERE is_read = 0");
    res.status(204).end();
  })
);

/** PATCH /admin/notifications/:id/read  -> 204 */
router.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    await pool.query("UPDATE admin_notifications SET is_read = 1 WHERE id = ?", [req.params.id]);
    res.status(204).end();
  })
);

export default router;