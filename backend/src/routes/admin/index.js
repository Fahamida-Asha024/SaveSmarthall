import { Router } from "express";
import users from "./users.js";
import dashboard from "./dashboard.js";
import notifications from "./notifications.js";
import settings from "./settings.js";
import config from "./config.js";
import roles from "./roles.js";
import audit from "./audit.js";
import reports from "./reports.js";
import profile from "./profile.js";
import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { logAction } from "../../utils/audit.js";

const router = Router();

router.use("/users", users);
router.use("/dashboard", dashboard);
router.use("/notifications", notifications);
router.use("/settings", settings);
router.use("/config", config);
router.use("/roles", roles);
router.use("/audit-log", audit);
router.use("/reports", reports);
router.use("/profile", profile);

/** GET /admin/halls   Response: string[] */
router.get(
  "/halls",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query("SELECT name FROM halls ORDER BY name");
    res.json(rows.map((r) => r.name));
  })
);

const eventsOut = (rows) => rows.map((r) => ({ key: r.key, label: r.label, enabled: !!r.enabled }));
const EVENTS_SQL = "SELECT `key`, label, enabled FROM notification_events ORDER BY sort_order";

/** GET /admin/notification-events   Response: { key, label, enabled }[] */
router.get(
  "/notification-events",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query(EVENTS_SQL);
    res.json(eventsOut(rows));
  })
);

/** PUT /admin/notification-events   body: { key, label, enabled }[]   Response: same */
router.put(
  "/notification-events",
  asyncHandler(async (req, res) => {
    if (!Array.isArray(req.body)) throw new HttpError(400, "Expected a list of events.");
    for (const e of req.body) {
      if (typeof e.key !== "string") continue;
      await pool.query("UPDATE notification_events SET enabled = ? WHERE `key` = ?", [e.enabled ? 1 : 0, e.key]);
    }
    await logAction(req, "Settings Updated", "notification-events", "Updated notification event settings");
    const [rows] = await pool.query(EVENTS_SQL);
    res.json(eventsOut(rows));
  })
);

export default router;