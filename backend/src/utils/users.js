import { pool } from "../config/db.js";

export const USER_SELECT = `
  SELECT u.*, h.name AS hall_name
  FROM users u
  LEFT JOIN halls h ON h.id = u.hall_id`;

// Frontend User: { id, fullName, email, role, hall, status, createdAt, lastActive }
export const userOut = (r) => ({
  id: String(r.id),
  fullName: r.full_name,
  email: r.email,
  role: r.role,
  hall: r.hall_name ?? null,
  status: r.status,
  createdAt: r.created_at,
  lastActive: r.last_active,
});

export async function findUser(id) {
  const [rows] = await pool.query(`${USER_SELECT} WHERE u.id = ?`, [id]);
  return rows[0] || null;
}