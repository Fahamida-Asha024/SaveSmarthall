import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in." });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [payload.sub]);
  const user = rows[0];
  if (!user || user.status !== "Active") {
    return res.status(401).json({ message: "Account is not available." });
  }
  req.user = user; // raw DB row (full_name, role, ...)
  next();
});

export const adminOnly = (req, res, next) =>
  req.user?.role === "Admin"
    ? next()
    : res.status(403).json({ message: "Admin access required." });