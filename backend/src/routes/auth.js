import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { pool } from "../config/db.js";
import { getSettings } from "../utils/settings.js";
import { userOut, findUser } from "../utils/users.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import {
  createHmac,
  randomInt,
  timingSafeEqual
} from "node:crypto";
import { sendMail } from "../utils/mailer.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: "Too many login attempts. Try again later." },
});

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

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    try {
      const { 
        fullName, email, phone, password, 
        studentId, session, department, hallName, block, roomNumber 
      } = req.body;

      console.log("REGISTER REQUEST DATA:", req.body); 

      if (!fullName || !email || !password) {
        throw new HttpError(400, "Name, email and password are required.");
      }

      const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
      if (existing.length > 0) {
        throw new HttpError(409, "A user with this email already exists.");
      }

      let hallId = null;
      if (hallName) {
        const [hall] = await pool.query("SELECT id FROM halls WHERE name = ?", [hallName]);
        if (hall.length > 0) hallId = hall[0].id;
      }

      const hash = await bcrypt.hash(password, 10);

      const [result] = await pool.query(
        `INSERT INTO users 
        (full_name, email, password_hash, role, hall_id, phone, status, student_id, session, department, block, room_number) 
        VALUES (?, ?, ?, 'Student', ?, ?, 'Active', ?, ?, ?, ?, ?)`,
        [fullName, email, hash, hallId, phone || "", studentId || null, session || null, department || null, block || null, roomNumber || null]
      );

      const token = jwt.sign({ sub: String(result.insertId) }, process.env.JWT_SECRET, {
        expiresIn: "1d",
      });

      res.status(201).json({ 
        message: "Registration successful", 
        token, 
        user: { id: result.insertId, fullName, email, role: 'Student' }
      });
    } catch (error) {
      console.error("REGISTRATION ERROR:", error.message); 
      res.status(500).json({ message: error.message });
    }
  })
);

export default router;