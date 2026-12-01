import { pool } from "../config/db.js";

// Notification fail korle main request jeno na bhange (audit.js er moto)
export async function notifyUser(userId, { type, title, message, complaintId = null }) {
  if (!userId) return;
  try {
    await pool.query(
      `INSERT INTO user_notifications (user_id, type, title, message, complaint_id)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, message.slice(0, 500), complaintId]
    );
  } catch (err) {
    console.error("User notification failed:", err.message);
  }
}

// Ei hall er sob active Hall Authority ke
export async function notifyHallAuthorities(hallId, payload) {
  try {
    const [rows] = await pool.query(
      "SELECT id FROM users WHERE role = 'Hall Authority' AND status = 'Active' AND hall_id = ?",
      [hallId]
    );
    await Promise.all(rows.map((r) => notifyUser(r.id, payload)));
  } catch (err) {
    console.error("Authority notification failed:", err.message);
  }
}
