import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../../config/db.js";
import { getSettings } from "../../utils/settings.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { logAction } from "../../utils/audit.js";

const router = Router();

async function profileOf(id) {
  const [[u]] = await pool.query("SELECT * FROM users WHERE id = ?", [id]);
  return {
    id: String(u.id),
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    designation: u.designation,
    role: u.role,
    accountStatus: u.status,
    profilePicture: u.profile_picture,
  };
}

/** GET /admin/profile */
router.get("/", asyncHandler(async (req, res) => res.json(await profileOf(req.user.id))));

/** PUT /admin/profile   body: { phone }   Response: Profile */
router.put(
  "/",
  asyncHandler(async (req, res) => {
    const phone = String(req.body.phone ?? "").trim();
    if (phone && !/^01\d{9}$/.test(phone)) {
      throw new HttpError(400, "Phone must be 11 digits and start with 01.");
    }
    await pool.query("UPDATE users SET phone = ? WHERE id = ?", [phone, req.user.id]);
    res.json(await profileOf(req.user.id));
  })
);

/** POST /admin/profile/change-password   body: { currentPassword, newPassword }  -> 204 */
router.post(
  "/change-password",
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) throw new HttpError(400, "Both passwords are required.");

    const { account } = await getSettings();
    if (String(newPassword).length < account.minPasswordLength) {
      throw new HttpError(400, `Password must be at least ${account.minPasswordLength} characters.`);
    }
    if (!(await bcrypt.compare(currentPassword, req.user.password_hash))) {
      throw new HttpError(400, "Current password is incorrect.");
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?", [hash, req.user.id]);
    await logAction(req, "Password Changed", req.user.id, "Changed own password");
    res.status(204).end();
  })
);

export default router;