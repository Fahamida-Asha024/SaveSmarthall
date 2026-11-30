import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "hallmate",
  waitForConnections: true,
  connectionLimit: 10,
  timezone: "Z",
   // JS Date <-> DATETIME shob UTC te
   allowPublicKeyRetrieval: true,
});

// NOW() o jeno UTC dey
pool.pool.on("connection", (conn) => conn.query("SET time_zone = '+00:00'"));

export async function connectDB() {
  await pool.query("SELECT 1");
  console.log("MySQL connected");
}