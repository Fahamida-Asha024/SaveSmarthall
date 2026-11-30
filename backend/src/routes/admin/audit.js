import { Router } from "express";
import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";

const router = Router();

const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");
const dateOnly = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);

const logOut = (r) => ({
  id: String(r.id),
  timestamp: r.timestamp,
  user: r.user_name,
  role: r.role,
  action: r.action,
  entityId: r.entity_id,
  description: r.description,
});

/**
 * GET /admin/audit-log?search=&role=&action=&startDate=&endDate=&page=&pageSize=
 * Response: { items: AuditLog[], total }
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { search, role, action } = req.query;
    const startDate = dateOnly(req.query.startDate);
    const endDate = dateOnly(req.query.endDate);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 8));

    const where = [];
    const params = [];
    if (role && role !== "All") { where.push("role = ?"); params.push(String(role)); }
    if (action && action !== "All") { where.push("action = ?"); params.push(String(action)); }
    if (search && String(search).trim()) {
      const like = `%${escapeLike(String(search).trim())}%`;
      where.push("(user_name LIKE ? OR description LIKE ? OR entity_id LIKE ?)");
      params.push(like, like, like);
    }
    if (startDate) { where.push("timestamp >= ?"); params.push(`${startDate} 00:00:00`); }
    if (endDate) { where.push("timestamp <= ?"); params.push(`${endDate} 23:59:59`); }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `SELECT * FROM audit_logs ${whereSql} ORDER BY timestamp DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`, params);
    res.json({ items: rows.map(logOut), total: Number(total) });
  })
);

/** GET /admin/audit-log/actions   Response: string[] */
router.get(
  "/actions",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query("SELECT DISTINCT action FROM audit_logs ORDER BY action");
    res.json(rows.map((r) => r.action));
  })
);

export default router;