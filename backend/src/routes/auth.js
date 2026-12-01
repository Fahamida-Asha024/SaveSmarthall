import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { pool } from "../config/db.js";
import { getSettings } from "../utils/settings.js";
import { userOut, findUser } from "../utils/users.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: "Too many login attempts. Try again later." },
});

/** POST /auth/login  body: { email, password }  Response: { token, user } */
router.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const [rows] = await pool.query("SELECT id, password_hash, status FROM users WHERE email = ?", [email]);
    const row = rows[0];
    const ok = row && (await bcrypt.compare(password, row.password_hash));
    if (!ok) throw new HttpError(401, "Invalid email or password.");
    if (row.status !== "Active") throw new HttpError(403, "This account is deactivated.");

    await pool.query("UPDATE users SET last_active = UTC_TIMESTAMP() WHERE id = ?", [row.id]);

    const { account } = await getSettings();
    const token = jwt.sign({ sub: String(row.id) }, process.env.JWT_SECRET, {
      expiresIn: `${account.sessionTimeoutMinutes}m`,
    });
    res.json({ token, user: userOut(await findUser(row.id)) });
  })
);

export default router;