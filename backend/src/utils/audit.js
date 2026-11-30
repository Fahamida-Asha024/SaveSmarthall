import { pool } from "../config/db.js";

// Audit/notification fail korle main request jeno na bhange
export async function logAction(req, action, entityId, description) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (actor_id, user_name, role, action, entity_id, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, req.user.full_name, req.user.role, action, String(entityId), description]
    );
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}

export async function notifyAdmins(type, title, message) {
  try {
    await pool.query(`INSERT INTO admin_notifications (type, title, message) VALUES (?, ?, ?)`, [
      type, title, message,
    ]);
  } catch (err) {
    console.error("Admin notification failed:", err.message);
  }
}