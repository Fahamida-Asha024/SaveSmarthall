import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool, connectDB } from "./config/db.js";
import { DEFAULT_SETTINGS } from "./utils/constants.js";

const PASSWORD = "Admin@123";
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const halls = ["Shaheed Zia Hall", "Begum Rokeya Hall", "Bangabandhu Hall", "Sultana Kamal Hall"];

const users = [
  ["Nusrat Jahan", "nusrat.admin@hallmate.edu", "Admin", null, "Active", 1000, "01711000000", "System Administrator"],
  ["Rafiul Islam", "rafiul@student.hallmate.edu", "Student", "Shaheed Zia Hall", "Active", 600, "", ""],
  ["Raisa Rahman", "raisa.cse@sust.edu", "Student", "Begum Rokeya Hall", "Active", 580, "", ""],
  ["Dr. Kamal Hossain", "kamal.authority@hallmate.edu", "Hall Authority", "Shaheed Zia Hall", "Active", 700, "", ""],
  ["Dr. Farida Yasmin", "farida.authority@hallmate.edu", "Hall Authority", "Begum Rokeya Hall", "Active", 680, "", ""],
  ["Prof. Anwar Sadat", "anwar.authority@hallmate.edu", "Hall Authority", "Bangabandhu Hall", "Inactive", 720, "", ""],
  ["Karim Uddin", "karim.maintenance@hallmate.edu", "Maintenance Staff", null, "Active", 750, "", ""],
  ["Sokal Mia", "sokal.maintenance@hallmate.edu", "Maintenance Staff", null, "Active", 740, "", ""],
];

const categories = [
  ["Room & Furniture", "Furniture damage, room fixtures", 1],
  ["Electrical", "Fans, lights, sockets, wiring", 1],
  ["Plumbing", "Leaks, taps, drainage", 1],
  ["Internet", "Wi-Fi and network connectivity", 1],
  ["Cleaning", "Housekeeping and sanitation", 1],
  ["Dining", "Dining hall related issues", 1],
  ["Security", "Safety and security concerns", 1],
  ["Environment", "Pest control, ventilation, cleanliness of surroundings", 1],
  ["Administration", "Administrative/paperwork issues", 0],
];

const priorities = [
  ["Low", "No urgency, can be scheduled normally"],
  ["Medium", "Should be addressed within a few days"],
  ["High", "Needs prompt attention within 24-48 hours"],
  ["Critical", "Immediate safety or habitability concern"],
];

const statuses = ["Pending", "Assigned", "In Progress", "Resolved", "Closed", "Reopened", "Rejected"];

const rolePermissions = {
  Student: ["Submit complaints", "View own complaints", "Track complaint status", "Comment/reply where allowed", "Reopen eligible complaints"],
  "Hall Authority": ["View complaints", "Review complaints", "Set/change complaint priority", "Assign work orders", "Assign maintenance staff", "Change complaint status", "Manage work orders", "Verify completed work", "Generate operational reports"],
  "Maintenance Staff": ["View assigned work", "Accept/reject assigned work where applicable", "Start work", "Update work progress", "Put work on hold/resume", "Complete work", "Upload completion evidence/photos"],
  Admin: ["Manage users", "Manage roles and permissions", "Manage complaint categories", "Manage complaint priorities", "Manage complaint statuses", "Manage system settings", "View system-wide reports", "View audit logs", "Configure notifications", "Manage Hall Authority and Maintenance Staff accounts"],
};

const events = [
  ["complaint_submitted", "New complaint submitted", 1],
  ["complaint_assigned", "Complaint assigned", 1],
  ["work_assigned", "Work assigned", 1],
  ["work_accepted", "Work accepted", 1],
  ["work_completed", "Work completed", 1],
  ["complaint_resolved", "Complaint resolved", 1],
  ["complaint_closed", "Complaint closed", 0],
  ["complaint_reopened", "Complaint reopened", 1],
];

async function run() {
  await connectDB();

  await pool.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const t of ["user_notifications", "complaints", "audit_logs", "admin_notifications", "notification_events", "settings",
                   "role_permissions", "config_items", "users", "halls"]) {
    await pool.query(`TRUNCATE TABLE ${t}`);
  }
  await pool.query("SET FOREIGN_KEY_CHECKS = 1");

  await pool.query("INSERT INTO halls (name) VALUES ?", [halls.map((h) => [h])]);
  const [hallRows] = await pool.query("SELECT id, name FROM halls");
  const hallId = Object.fromEntries(hallRows.map((h) => [h.name, h.id]));

  const hash = await bcrypt.hash(PASSWORD, 10);
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, hall_id, status, phone, designation, last_active, created_at) VALUES ?`,
    [users.map(([name, email, role, hall, status, age, phone, desig]) => [
      name, email, hash, role, hall ? hallId[hall] : null, status, phone, desig,
      daysAgo(Math.floor(Math.random() * 5)), daysAgo(age),
    ])]
  );
  const [[admin]] = await pool.query("SELECT id, full_name, email FROM users WHERE role = 'Admin' LIMIT 1");
  const [students] = await pool.query("SELECT id FROM users WHERE role = 'Student'");

  await pool.query("INSERT INTO config_items (resource, name, description, active) VALUES ?", [[
    ...categories.map(([n, d, a]) => ["categories", n, d, a]),
    ...priorities.map(([n, d]) => ["priorities", n, d, 1]),
    ...statuses.map((n) => ["statuses", n, "", 1]),
  ]]);

  const perms = [];
  for (const [role, labels] of Object.entries(rolePermissions)) {
    labels.forEach((label, i) => perms.push([role, label, 1, i]));
  }
  await pool.query("INSERT INTO role_permissions (role, label, enabled, sort_order) VALUES ?", [perms]);

  await pool.query("INSERT INTO settings (`key`, value) VALUES ('system', ?)", [JSON.stringify(DEFAULT_SETTINGS)]);
  await pool.query("INSERT INTO notification_events (`key`, label, enabled, sort_order) VALUES ?", [
    events.map(([k, l, e], i) => [k, l, e, i]),
  ]);

  await pool.query("INSERT INTO admin_notifications (type, title, message, timestamp, is_read) VALUES ?", [[
    ["user", "New Hall Authority Registered", "Dr. Farida Yasmin has been registered as Hall Authority for Begum Rokeya Hall.", daysAgo(1), 0],
    ["alert", "High Complaint Volume", "Shaheed Zia Hall has 14 pending complaints, above the usual threshold.", daysAgo(1), 0],
    ["system", "Category Updated", 'The "Administration" complaint category was deactivated.', daysAgo(3), 1],
  ]]);

  await pool.query("INSERT INTO audit_logs (timestamp, actor_id, user_name, role, action, entity_id, description) VALUES ?", [[
    [daysAgo(2), admin.id, admin.full_name, "Admin", "User Deactivated", "seed", "Deactivated account for Prof. Anwar Sadat"],
    [daysAgo(3), admin.id, admin.full_name, "Admin", "Category Updated", "seed", "Deactivated category: Administration"],
  ]]);

  // Reports/dashboard er jonno 120 ta sample complaint
  const catNames = categories.filter((c) => c[2]).map((c) => c[0]);
  const prioNames = priorities.map((p) => p[0]);
  const pool_ = ["Pending", "Pending", "Assigned", "In Progress", "In Progress", "Resolved", "Resolved", "Resolved", "Resolved", "Closed", "Reopened", "Rejected"];
  const complaints = Array.from({ length: 120 }, (_, i) => {
    const created = daysAgo(Math.floor(Math.random() * 180));
    const status = pick(pool_);
    const done = status === "Resolved" || status === "Closed";
    const resolvedAt = done
      ? new Date(Math.min(Date.now(), created.getTime() + (0.5 + Math.random() * 6) * 86400000))
      : null;
    return [
      `CMP-${created.getUTCFullYear()}-${String(i + 1).padStart(5, "0")}`,
      `Sample complaint ${i + 1}`,
      pick(catNames), pick(prioNames), status,
      hallId[pick(halls)], pick(students).id,
      new Date(created.getTime() + 5 * 86400000), resolvedAt,
      status === "Reopened" || Math.random() < 0.05 ? 1 : 0,
      created,
    ];
  });
  await pool.query(
    `INSERT INTO complaints (complaint_code, title, category, priority, status, hall_id, student_id, due_date, resolved_at, reopen_count, created_at) VALUES ?`,
    [complaints]
  );

  console.log(`Seed done. Admin login: ${admin.email} / ${PASSWORD}`);
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});