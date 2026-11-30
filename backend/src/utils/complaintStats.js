import { pool } from "../config/db.js";

export async function getComplaintCounts(whereSql = "", params = []) {
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) AS n FROM complaints ${whereSql} GROUP BY status`,
    params
  );
  const by = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  const total = rows.reduce((sum, r) => sum + Number(r.n), 0);
  return {
    total,
    pending: by["Pending"] || 0,
    inProgress: (by["Assigned"] || 0) + (by["In Progress"] || 0),
    resolved: by["Resolved"] || 0,
    closed: by["Closed"] || 0,
    reopened: by["Reopened"] || 0,
  };
}