import { request, USE_MOCK } from "./apiClient";
import {
  mockAdmin,
  mockUsers,
  mockHalls,
  mockRolePermissions,
  mockCategories,
  mockPriorityLevels,
  mockComplaintStatusesConfig,
  mockAdminNotifications,
  mockAuditLog,
  mockNotificationSettings,
  mockComplaintsByCategory,
  mockComplaintsByPriority,
  mockComplaintsOverTime,
  mockResolutionStats,
  mockSystemComplaintCounts,
  getSystemStats,
} from "../mockAdminData";

/* ==================================================================
   HallMate — Admin API

   Prottek function er duita part:
     1. USE_MOCK true  -> niche-er in-memory mock data diye kaj kore
     2. USE_MOCK false -> real backend endpoint e request pathay

   Backend korar por .env e VITE_USE_MOCK=false kore din.
   Response shape gula prottek function er upore comment kora ache.
================================================================== */

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---------------- mock database (session-er moddhe persist kore) ----------------
const db = {
  users: clone(mockUsers),
  notifications: clone(mockAdminNotifications),
  config: {
    categories: clone(mockCategories),
    priorities: clone(mockPriorityLevels),
    statuses: clone(mockComplaintStatusesConfig),
  },
  rolePermissions: Object.fromEntries(
    Object.entries(mockRolePermissions).map(([role, perms]) => [
      role,
      perms.map((label) => ({ label, enabled: true })),
    ])
  ),
  notificationEvents: clone(mockNotificationSettings),
  settings: {
    complaint: {
      maxAttachments: 5,
      maxFileSizeMb: 5,
      allowedFormats: "JPG, PNG",
      allowReopening: true,
      reopenWindowDays: 7,
    },
    account: {
      minPasswordLength: 8,
      requireEmailVerification: true,
      autoActivateAccounts: false,
      sessionTimeoutMinutes: 60,
    },
    notification: { emailNotifications: true, inAppNotifications: true },
  },
  admin: clone(mockAdmin),
};

const CONFIG_PREFIX = { categories: "CAT", priorities: "PR", statuses: "ST" };

/* ==================================================================
   USERS  (Users / Hall Authorities / Maintenance Staff — same API,
   role query parameter diye alada kora hoy)
================================================================== */

/**
 * GET /admin/users?role=&search=&status=&hall=&page=&pageSize=
 * Response: { items: User[], total: number }
 * User: { id, fullName, email, role, hall, status, createdAt, lastActive }
 */
export async function getUsers({ role, search, status, hall, page = 1, pageSize = 6 } = {}) {
  if (!USE_MOCK) {
    return request("/admin/users", { params: { role, search, status, hall, page, pageSize } });
  }
  await delay();
  let result = [...db.users];
  if (role && role !== "All") result = result.filter((u) => u.role === role);
  if (status && status !== "All") result = result.filter((u) => u.status === status);
  if (hall && hall !== "All") result = result.filter((u) => u.hall === hall);
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return {
    items: clone(result.slice((page - 1) * pageSize, page * pageSize)),
    total: result.length,
  };
}

/**
 * POST /admin/users      body: { fullName, email, role, hall, status }
 * Response: User (created)   | 409 { message } jodi email already thake
 */
export async function createUser(data) {
  if (!USE_MOCK) return request("/admin/users", { method: "POST", body: data });
  await delay();
  if (db.users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
    throw new Error("A user with this email already exists.");
  }
  const user = {
    ...data,
    id: `USR-${Date.now()}`,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    status: data.status || "Active",
  };
  db.users.push(user);
  return clone(user);
}

/** PUT /admin/users/:id   body: same as create   Response: User (updated) */
export async function updateUser(id, data) {
  if (!USE_MOCK) return request(`/admin/users/${id}`, { method: "PUT", body: data });
  await delay();
  if (db.users.some((u) => u.id !== id && u.email.toLowerCase() === data.email.toLowerCase())) {
    throw new Error("A user with this email already exists.");
  }
  const index = db.users.findIndex((u) => u.id === id);
  if (index === -1) throw new Error("User not found.");
  db.users[index] = { ...db.users[index], ...data, id };
  return clone(db.users[index]);
}

/** PATCH /admin/users/:id/status   body: { status: "Active" | "Inactive" }   Response: User */
export async function setUserStatus(id, status) {
  if (!USE_MOCK) return request(`/admin/users/${id}/status`, { method: "PATCH", body: { status } });
  await delay();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User not found.");
  if (user.id === db.admin.id) throw new Error("You cannot change your own account status.");
  user.status = status;
  return clone(user);
}

/** DELETE /admin/users/:id   Response: 204 */
export async function deleteUser(id) {
  if (!USE_MOCK) return request(`/admin/users/${id}`, { method: "DELETE" });
  await delay();
  if (id === db.admin.id) throw new Error("You cannot delete your own account.");
  db.users = db.users.filter((u) => u.id !== id);
  return null;
}

/** POST /admin/users/:id/reset-password   Response: { message } (email e reset link jabe) */
export async function resetUserPassword(id) {
  if (!USE_MOCK) return request(`/admin/users/${id}/reset-password`, { method: "POST" });
  await delay();
  return { message: "Password reset link sent." };
}

/** GET /admin/halls   Response: string[]  (hall er nam) */
export async function getHalls() {
  if (!USE_MOCK) return request("/admin/halls");
  await delay(50);
  return [...mockHalls];
}

/* ==================================================================
   DASHBOARD
================================================================== */

/**
 * GET /admin/dashboard
 * Response: {
 *   userStats: { totalUsers, totalStudents, totalHallAuthorities,
 *                totalMaintenanceStaff, activeUsers, inactiveUsers },
 *   complaintCounts: { total, pending, inProgress, resolved, closed, reopened },
 *   recentUsers: User[]   (latest 5),
 *   recentActivity: AuditLog[]   (latest 5)
 * }
 */
export async function getDashboard() {
  if (!USE_MOCK) return request("/admin/dashboard");
  await delay();
  return clone({
    userStats: getSystemStats(db.users),
    complaintCounts: mockSystemComplaintCounts,
    recentUsers: [...db.users]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5),
    recentActivity: [...mockAuditLog]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5),
  });
}

/* ==================================================================
   NOTIFICATIONS (admin-er inbox)
================================================================== */

/**
 * GET /admin/notifications
 * Response: Notification[]  { id, type, title, message, timestamp, read }
 * type: "user" | "alert" | "system" | "report"
 */
export async function getNotifications() {
  if (!USE_MOCK) return request("/admin/notifications");
  await delay();
  return clone(db.notifications);
}

/** PATCH /admin/notifications/:id/read   Response: 204 */
export async function markNotificationRead(id) {
  if (!USE_MOCK) return request(`/admin/notifications/${id}/read`, { method: "PATCH" });
  await delay(100);
  const n = db.notifications.find((item) => item.id === id);
  if (n) n.read = true;
  return null;
}

/** PATCH /admin/notifications/read-all   Response: 204 */
export async function markAllNotificationsRead() {
  if (!USE_MOCK) return request("/admin/notifications/read-all", { method: "PATCH" });
  await delay(100);
  db.notifications.forEach((n) => { n.read = true; });
  return null;
}

/* ==================================================================
   SYSTEM SETTINGS
================================================================== */

/**
 * GET /admin/settings
 * Response: {
 *   complaint: { maxAttachments, maxFileSizeMb, allowedFormats, allowReopening, reopenWindowDays },
 *   account: { minPasswordLength, requireEmailVerification, autoActivateAccounts, sessionTimeoutMinutes },
 *   notification: { emailNotifications, inAppNotifications }
 * }
 */
export async function getSystemSettings() {
  if (!USE_MOCK) return request("/admin/settings");
  await delay();
  return clone(db.settings);
}

/** PUT /admin/settings   body: same shape as GET   Response: same shape */
export async function updateSystemSettings(data) {
  if (!USE_MOCK) return request("/admin/settings", { method: "PUT", body: data });
  await delay();
  db.settings = clone(data);
  return clone(db.settings);
}

/** GET /admin/notification-events   Response: { key, label, enabled }[] */
export async function getNotificationEvents() {
  if (!USE_MOCK) return request("/admin/notification-events");
  await delay();
  return clone(db.notificationEvents);
}

/** PUT /admin/notification-events   body: { key, label, enabled }[]   Response: same */
export async function updateNotificationEvents(events) {
  if (!USE_MOCK) return request("/admin/notification-events", { method: "PUT", body: events });
  await delay();
  db.notificationEvents = clone(events);
  return clone(db.notificationEvents);
}

/* ==================================================================
   COMPLAINT CONFIG — resource: "categories" | "priorities" | "statuses"
   Item: { id, name, description?, active }
================================================================== */

/** GET /admin/config/:resource   Response: Item[] */
export async function getConfigItems(resource) {
  if (!USE_MOCK) return request(`/admin/config/${resource}`);
  await delay();
  return clone(db.config[resource]);
}

/** POST /admin/config/:resource   body: { name, description, active }   Response: Item */
export async function createConfigItem(resource, data) {
  if (!USE_MOCK) return request(`/admin/config/${resource}`, { method: "POST", body: data });
  await delay();
  if (db.config[resource].some((i) => i.name.toLowerCase() === data.name.toLowerCase())) {
    throw new Error(`"${data.name}" already exists.`);
  }
  const item = { ...data, id: `${CONFIG_PREFIX[resource]}-${Date.now()}` };
  db.config[resource].push(item);
  return clone(item);
}

/** PUT /admin/config/:resource/:id   body: { name, description, active }   Response: Item */
export async function updateConfigItem(resource, id, data) {
  if (!USE_MOCK) return request(`/admin/config/${resource}/${id}`, { method: "PUT", body: data });
  await delay();
  const index = db.config[resource].findIndex((i) => i.id === id);
  if (index === -1) throw new Error("Item not found.");
  db.config[resource][index] = { ...db.config[resource][index], ...data, id };
  return clone(db.config[resource][index]);
}

/** DELETE /admin/config/:resource/:id   Response: 204 */
export async function deleteConfigItem(resource, id) {
  if (!USE_MOCK) return request(`/admin/config/${resource}/${id}`, { method: "DELETE" });
  await delay();
  db.config[resource] = db.config[resource].filter((i) => i.id !== id);
  return null;
}

/* ==================================================================
   ROLES & PERMISSIONS
================================================================== */

/** GET /admin/roles   Response: { [role]: { label, enabled }[] } */
export async function getRolePermissions() {
  if (!USE_MOCK) return request("/admin/roles");
  await delay();
  return clone(db.rolePermissions);
}

/** PUT /admin/roles/:role   body: { permissions: { label, enabled }[] }   Response: same list */
export async function updateRolePermissions(role, permissions) {
  if (!USE_MOCK) {
    return request(`/admin/roles/${encodeURIComponent(role)}`, {
      method: "PUT",
      body: { permissions },
    });
  }
  await delay();
  db.rolePermissions[role] = clone(permissions);
  return clone(db.rolePermissions[role]);
}

/* ==================================================================
   ACTIVITY LOG
================================================================== */

/**
 * GET /admin/audit-log?search=&role=&action=&startDate=&endDate=&page=&pageSize=
 * Response: { items: AuditLog[], total: number }
 * AuditLog: { id, timestamp, user, role, action, entityId, description }
 */
export async function getAuditLog({
  search, role, action, startDate, endDate, page = 1, pageSize = 8,
} = {}) {
  if (!USE_MOCK) {
    return request("/admin/audit-log", {
      params: { search, role, action, startDate, endDate, page, pageSize },
    });
  }
  await delay();
  let result = [...mockAuditLog];
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (l) =>
        l.user.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.entityId.toLowerCase().includes(q)
    );
  }
  if (role && role !== "All") result = result.filter((l) => l.role === role);
  if (action && action !== "All") result = result.filter((l) => l.action === action);
  if (startDate) result = result.filter((l) => new Date(l.timestamp) >= new Date(startDate));
  if (endDate) {
    result = result.filter((l) => new Date(l.timestamp) <= new Date(`${endDate}T23:59:59`));
  }
  result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return {
    items: clone(result.slice((page - 1) * pageSize, page * pageSize)),
    total: result.length,
  };
}

/** GET /admin/audit-log/actions   Response: string[]  (filter dropdown er jonno) */
export async function getAuditActions() {
  if (!USE_MOCK) return request("/admin/audit-log/actions");
  await delay(50);
  return [...new Set(mockAuditLog.map((l) => l.action))];
}

/* ==================================================================
   REPORTS
================================================================== */

/**
 * GET /admin/reports?startDate=&endDate=
 * Response: {
 *   counts: { total, pending, inProgress, resolved, closed, reopened },
 *   resolutionStats: { resolutionRate, avgResolutionTimeDays, reopenedRate, overdueRate },
 *   byCategory: { category, count }[],
 *   byPriority: { priority, count }[],
 *   overTime: { month, submitted, resolved }[]
 * }
 */
export async function getReports({ startDate, endDate } = {}) {
  if (!USE_MOCK) return request("/admin/reports", { params: { startDate, endDate } });
  await delay();
  return clone({
    counts: mockSystemComplaintCounts,
    resolutionStats: mockResolutionStats,
    byCategory: mockComplaintsByCategory,
    byPriority: mockComplaintsByPriority,
    overTime: mockComplaintsOverTime,
  });
}

/* ==================================================================
   ADMIN PROFILE
================================================================== */

/**
 * GET /admin/profile
 * Response: { id, fullName, email, phone, designation, role, accountStatus, profilePicture }
 */
export async function getAdminProfile() {
  if (!USE_MOCK) return request("/admin/profile");
  await delay(100);
  return clone(db.admin);
}

/** PUT /admin/profile   body: { phone }   Response: Profile */
export async function updateAdminProfile(data) {
  if (!USE_MOCK) return request("/admin/profile", { method: "PUT", body: data });
  await delay();
  db.admin = { ...db.admin, ...data };
  return clone(db.admin);
}

/** POST /admin/profile/change-password   body: { currentPassword, newPassword }   Response: 204 */
export async function changeAdminPassword({ currentPassword, newPassword }) {
  if (!USE_MOCK) {
    return request("/admin/profile/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  }
  await delay();
  if (!currentPassword || !newPassword) throw new Error("Both passwords are required.");
  return null;
}