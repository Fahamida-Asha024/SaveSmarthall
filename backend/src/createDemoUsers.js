
import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool, connectDB } from "./config/db.js";

const demoPassword = "SmartHall@123";

const users = [
  {
    full_name: "Demo Student",
    email: "student@smarthall.com",
    role: "Student",
  },
  {
    full_name: "Demo Hall Authority",
    email: "authority@smarthall.com",
    role: "Hall Authority",
  },
  {
    full_name: "Demo Maintenance Staff",
    email: "maintenance@smarthall.com",
    role: "Maintenance Staff",
  },
  {
    full_name: "Demo Admin",
    email: "admin@smarthall.com",
    role: "Admin",
  },
];

async function createDemoUsers() {
  try {
    await connectDB();

    const passwordHash = await bcrypt.hash(demoPassword, 12);

    for (const user of users) {
      await pool.query(
        `INSERT INTO users
          (full_name, email, password_hash, role, status)
         VALUES (?, ?, ?, ?, 'Active')
         ON DUPLICATE KEY UPDATE
          full_name = VALUES(full_name),
          password_hash = VALUES(password_hash),
          role = VALUES(role),
          status = 'Active'`,
        [user.full_name, user.email, passwordHash, user.role]
      );

      console.log(`Created/updated: ${user.email}`);
    }

    console.log("\nDemo accounts are ready!");
    console.log(`Temporary password: ${demoPassword}`);
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

createDemoUsers();
