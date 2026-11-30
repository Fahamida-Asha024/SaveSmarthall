import { Router } from "express";
import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { ROLES } from "../../utils/constants.js";
import { logAction } from "../../utils/audit.js";

const router = Router();

// Ei duita off korle admin nijei lock out hoye jabe
const LOCKED = ["Manage users", "Manage roles and permissions"];

async function permissionsOf(role) {
  const [rows] = await pool.query(
    "SELECT label, enabled FROM role_permissions WHERE role = ? ORDER BY sort_order, id",
    [role]
  );
  return rows.map((r) => ({ label: r.label, enabled: !!r.enabled }));
}

/** GET /admin/roles   Response: { [role]: { label, enabled }[] } */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const out = {};
    for (const role of ROLES) out[role] = await permissionsOf(role);
    res.json(out);
  })
);

/** PUT /admin/roles/:role   body: { permissions: { label, enabled }[] }   Response: same list */
router.put(
  "/:role",
  asyncHandler(async (req, res) => {
    const { role } = req.params;
    if (!ROLES.includes(role)) throw new HttpError(404, "Unknown role.");
    const incoming = req.body.permissions;
    if (!Array.isArray(incoming)) throw new HttpError(400, "permissions must be a list.");

    if (role === "Admin" && incoming.some((p) => LOCKED.includes(p.label) && !p.enabled)) {
      throw new HttpError(400, `Admin must keep: ${LOCKED.join(", ")}.`);
    }

    // Shudhu existing permission er enabled toggle hoy, notun label add hoy na
    for (const p of incoming) {
      if (typeof p.label !== "string") continue;
      await pool.query("UPDATE role_permissions SET enabled = ? WHERE role = ? AND label = ?", [
        p.enabled ? 1 : 0, role, p.label,
      ]);
    }
    await logAction(req, "Permissions Updated", role, `Updated permissions for ${role}`);
    res.json(await permissionsOf(role));
  })
);

export default router;