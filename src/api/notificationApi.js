import { request } from "./apiClient";

export const getNotifications = () => request("/notifications");
export const markNotificationRead = (id) => request(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => request("/notifications/read-all", { method: "PATCH" });
