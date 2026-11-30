import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import { protect, adminOnly } from "./middleware/auth.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin/index.js";
import studentRoutes from "./routes/student.js";
import authorityRoutes from "./routes/authority.js"; 
import maintenanceRoutes from "./routes/maintenance.js";
const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").split(","),
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/authority", protect, authorityRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/maintenance", protect, maintenanceRoutes);
app.use("/api/student", protect, studentRoutes);
app.use("/api/admin", protect, adminOnly, adminRoutes);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((err) => {
    console.error("Failed to start:", err.message);
    process.exit(1);
  });