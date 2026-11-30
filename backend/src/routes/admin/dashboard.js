import { Router } from "express";
import { pool } from "../../config/db.js";
import { USER_SELECT, userOut } from "../../utils/users.js";
import { getComplaintCounts } from "../../utils/complaintStats.js";
import asyncHandler from "../../utils/asyncHandler.js";

const router = Router();

const logOut = (r) => ({
  id: String(r.id),
  timestamp: r.timestamp,
  user: r.user_name,
  role: r.role,
  action: r.action,
  entityId: r.entity_id,
  description: r.description,
});

/** GET /admin/dashboard */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [[stats]] = await pool.query(`
      SELECT COUNT(*) AS totalUsers,
             COALESCE(SUM(role = 'Student'), 0) AS totalStudents,
             COALESCE(SUM(role = 'Hall Authority'), 0) AS totalHallAuthorities,
             COALESCE(SUM(role = 'Maintenance Staff'), 0) AS totalMaintenanceStaff,
             COALESCE(SUM(status = 'Active'), 0) AS activeUsers,
             COALESCE(SUM(status = 'Inactive'), 0) AS inactiveUsers
      FROM users`);
    const complaintCounts = await getComplaintCounts();
    const [recentUsers] = await pool.query(`${USER_SELECT} ORDER BY u.created_at DESC, u.id DESC LIMIT 5`);
    const [recentLogs] = await pool.query("SELECT * FROM audit_logs ORDER BY timestamp DESC, id DESC LIMIT 5");

    res.json({
      userStats: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, Number(v)])),
      complaintCounts,
      recentUsers: recentUsers.map(userOut),
      recentActivity: recentLogs.map(logOut),
    });
  })
);

export default router;