// path: backend/src/routes/profile.js (পুরো ফাইল)
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { protect } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "..", "..", "uploads", "avatars");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `user-${req.user.id}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, "Only JPG, PNG or WEBP images are allowed."));
  },
});

const router = Router();

router.use(protect);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.phone, u.designation, u.hall_id,
              u.profile_picture, h.name AS hall_name
       FROM users u
       LEFT JOIN halls h ON u.hall_id = h.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (!rows[0]) {
      throw new HttpError(404, "User not found");
    }

    res.json(rows[0]);
  })
);

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const { phone } = req.body;

    if (phone && !/^01\d{9}$/.test(phone)) {
      throw new HttpError(400, "Phone must be 11 digits and start with 01.");
    }

    await pool.query(
      "UPDATE users SET phone = ? WHERE id = ?",
      [phone || "", req.user.id]
    );

    res.json({ message: "Profile updated successfully" });
  })
);

router.post(
  "/picture",
  upload.single("picture"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "No image uploaded.");
    const url = `/uploads/avatars/${req.file.filename}`;
    await pool.query("UPDATE users SET profile_picture = ? WHERE id = ?", [url, req.user.id]);
    res.json({ profilePicture: url });
  })
);

export default router;