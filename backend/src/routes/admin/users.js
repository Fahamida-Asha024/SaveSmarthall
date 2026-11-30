import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { pool } from "../../config/db.js";
import { USER_SELECT, userOut, findUser } from "../../utils/users.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { ROLES, STATUSES } from "../../utils/constants.js";
import { logAction, notifyAdmins } from "../../utils/audit.js";
import { sendMail } from "../../utils/mailer.js";

const router = Router();

const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");

async function normalise(body) {
  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const role = body.role;
  const status = body.status || "Active";

  if (!fullName) throw new HttpError(400, "Full name is required.");
  if (fullName.length > 100) throw new HttpError(400, "Full name is too long.");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (!ROLES.includes(role)) throw new HttpError(400, "Invalid role.");
  if (!STATUSES.includes(status)) throw new HttpError(400, "Invalid status.");

  let hallName = body.hall || null;
  if (role === "Hall Authority" && !hallName) {
    throw new HttpError(400, "Hall is required for a Hall Authority.");
  }
  if (role === "Maintenance Staff" || role === "Admin") hallName = null;

  let hallId = null;
  if (hallName) {
    const [[hall]] = await pool.query("SELECT id FROM halls WHERE name = ?", [hallName]);
    if (!hall) throw new HttpError(400, "Selected hall does not exist.");
    hallId = hall.id;
  }
  return { fullName, email, role, status, hallId };
}

/**
 * GET /admin/users?role=&search=&status=&hall=&page=&pageSize=
 * Response: { items: User[], total }
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { role, status, hall, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 6));

    const where = [];
    const params = [];
    if (role && role !== "All") { where.push("u.role = ?"); params.push(String(role)); }
    if (status && status !== "All") { where.push("u.status = ?"); params.push(String(status)); }
    if (hall && hall !== "All") { where.push("h.name = ?"); params.push(String(hall)); }
    if (search && String(search).trim()) {
      const like = `%${escapeLike(String(search).trim())}%`;
      where.push("(u.full_name LIKE ? OR u.email LIKE ?)");
      params.push(like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `${USER_SELECT} ${whereSql} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u LEFT JOIN halls h ON h.id = u.hall_id ${whereSql}`,
      params
    );
    res.json({ items: rows.map(userOut), total: Number(total) });
  })
);

/** POST /admin/users   body: { fullName, email, role, hall, status }   -> 201 User | 409 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const d = await normalise(req.body);

    // Form e password nai, tai temporary password; user login korar por change korbe
    const tempPassword = crypto.randomBytes(9).toString("base64url");
    const hash = await bcrypt.hash(tempPassword, 10);

    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, hall_id, status, must_change_password, last_active)
       VALUES (?, ?, ?, ?, ?, ?, 1, NULL)`,
      [d.fullName, d.email, hash, d.role, d.hallId, d.status]
    );

    await sendMail({
      to: d.email,
      subject: "Your HallMate account",
      text: `Hello ${d.fullName},\nAn account was created for you.\nTemporary password: ${tempPassword}\nPlease change it after logging in.`,
    });
    await logAction(req, "User Created", result.insertId, `Created ${d.role} account for ${d.fullName}`);
    await notifyAdmins("user", "New User Created", `${d.fullName} was added as ${d.role}.`);

    res.status(201).json(userOut(await findUser(result.insertId)));
  })
);

/** PUT /admin/users/:id   body: same as create   Response: User */
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const user = await findUser(req.params.id);
    if (!user) throw new HttpError(404, "User not found.");

    const d = await normalise(req.body);
    if (user.id === req.user.id && (d.role !== user.role || d.status !== user.status)) {
      throw new HttpError(400, "You cannot change your own role or status.");
    }

    await pool.query(
      "UPDATE users SET full_name = ?, email = ?, role = ?, hall_id = ?, status = ? WHERE id = ?",
      [d.fullName, d.email, d.role, d.hallId, d.status, user.id]
    );
    await logAction(req, "User Updated", user.id, `Updated account for ${d.fullName}`);
    res.json(userOut(await findUser(user.id)));
  })
);

/** PATCH /admin/users/:id/status   body: { status }   Response: User */
router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) throw new HttpError(400, "Invalid status.");

    const user = await findUser(req.params.id);
    if (!user) throw new HttpError(404, "User not found.");
    if (user.id === req.user.id) {
      throw new HttpError(400, "You cannot change your own account status.");
    }

    await pool.query("UPDATE users SET status = ? WHERE id = ?", [status, user.id]);

    const word = status === "Active" ? "Activated" : "Deactivated";
    await logAction(req, `User ${word}`, user.id, `${word} account for ${user.full_name}`);
    if (status === "Inactive") {
      await notifyAdmins("user", "Account Deactivated", `${user.full_name}'s ${user.role} account was deactivated.`);
    }
    res.json(userOut(await findUser(user.id)));
  })
);

/** DELETE /admin/users/:id   -> 204 */
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const user = await findUser(req.params.id);
    if (!user) throw new HttpError(404, "User not found.");
    if (user.id === req.user.id) throw new HttpError(400, "You cannot delete your own account.");

    await pool.query("DELETE FROM users WHERE id = ?", [user.id]);
    await logAction(req, "User Deleted", user.id, `Deleted account for ${user.full_name}`);
    res.status(204).end();
  })
);

/** POST /admin/users/:id/reset-password   Response: { message } */
router.post(
  "/:id/reset-password",
  asyncHandler(async (req, res) => {
    const user = await findUser(req.params.id);
    if (!user) throw new HttpError(404, "User not found.");

    const token = crypto.randomBytes(32).toString("hex");
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    await pool.query(
      "UPDATE users SET reset_token_hash = ?, reset_token_expires = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR) WHERE id = ?",
      [hash, user.id]
    );

    const link = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`;
    await sendMail({ to: user.email, subject: "Reset your HallMate password", text: `Use this link within 1 hour: ${link}` });
    await logAction(req, "Password Reset", user.id, `Sent password reset link to ${user.full_name}`);
    res.json({ message: "Password reset link sent." });
  })
);

export default router;