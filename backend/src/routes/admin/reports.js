import { Router } from "express";
import { pool } from "../../config/db.js";
import { getComplaintCounts } from "../../utils/complaintStats.js";
import asyncHandler from "../../utils/asyncHandler.js";

const router = Router();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);
const dateOnly = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);

function rangeWhere(startDate, endDate, extra = []) {
  const conds = [...extra];
  const params = [];
  if (startDate) { conds.push("created_at >= ?"); params.push(`${startDate} 00:00:00`); }
  if (endDate) { conds.push("created_at <= ?"); params.push(`${endDate} 23:59:59`); }
  return { sql: conds.length ? `WHERE ${conds.join(" AND ")}` : "", params };
}

/**
 * GET /admin/reports?startDate=&endDate=
 * Response: { counts, resolutionStats, byCategory, byPriority, overTime }
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const startDate = dateOnly(req.query.startDate);
    const endDate = dateOnly(req.query.endDate);

    const base = rangeWhere(startDate, endDate);
    const resolved = rangeWhere(startDate, endDate, ["resolved_at IS NOT NULL"]);
    const reopenedW = rangeWhere(startDate, endDate, ["reopen_count > 0"]);
    const overdueW = rangeWhere(startDate, endDate, [
      "due_date < UTC_TIMESTAMP()",
      "status NOT IN ('Resolved','Closed','Rejected')",
    ]);

    const counts = await getComplaintCounts(base.sql, base.params);

    const [catRows] = await pool.query(
      `SELECT category, COUNT(*) AS n FROM complaints ${base.sql} GROUP BY category ORDER BY n DESC`,
      base.params
    );
    const [prioRows] = await pool.query(
      `SELECT priority, COUNT(*) AS n FROM complaints ${base.sql} GROUP BY priority`,
      base.params
    );
    const [prioConfig] = await pool.query("SELECT name FROM config_items WHERE resource = 'priorities' ORDER BY id");
    const [[avg]] = await pool.query(
      `SELECT AVG(TIMESTAMPDIFF(SECOND, created_at, resolved_at)) AS avgSec FROM complaints ${resolved.sql}`,
      resolved.params
    );
    const [[reopened]] = await pool.query(`SELECT COUNT(*) AS n FROM complaints ${reopenedW.sql}`, reopenedW.params);
    const [[overdue]] = await pool.query(`SELECT COUNT(*) AS n FROM complaints ${overdueW.sql}`, overdueW.params);

    // byPriority: config-er order e, count 0 hole o dekhabe
    const prioMap = Object.fromEntries(prioRows.map((r) => [r.priority, Number(r.n)]));
    const byPriority = prioConfig.map((p) => ({ priority: p.name, count: prioMap[p.name] || 0 }));

    // overTime: shesh 6 mash (endDate thakle sheta dhore), UTC te
    const anchor = endDate ? new Date(`${endDate}T00:00:00Z`) : new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1));
      months.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 });
    }
    const from = new Date(Date.UTC(months[0].y, months[0].m - 1, 1));
    const to = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 1));

    const monthly = async (col) => {
      const [rows] = await pool.query(
        `SELECT YEAR(${col}) AS y, MONTH(${col}) AS m, COUNT(*) AS n
         FROM complaints WHERE ${col} >= ? AND ${col} < ?
         GROUP BY YEAR(${col}), MONTH(${col})`,
        [from, to]
      );
      return new Map(rows.map((r) => [`${r.y}-${r.m}`, Number(r.n)]));
    };
    const submitted = await monthly("created_at");
    const resolvedMap = await monthly("resolved_at");

    const overTime = months.map(({ y, m }) => ({
      month: MONTHS[m - 1],
      submitted: submitted.get(`${y}-${m}`) || 0,
      resolved: resolvedMap.get(`${y}-${m}`) || 0,
    }));

    res.json({
      counts,
      resolutionStats: {
        resolutionRate: pct(counts.resolved + counts.closed, counts.total),
        avgResolutionTimeDays: avg.avgSec ? Math.round((Number(avg.avgSec) / 86400) * 10) / 10 : 0,
        reopenedRate: pct(Number(reopened.n), counts.total),
        overdueRate: pct(Number(overdue.n), counts.total),
      },
      byCategory: catRows.map((r) => ({ category: r.category, count: Number(r.n) })),
      byPriority,
      overTime,
    });
  })
);

export default router;