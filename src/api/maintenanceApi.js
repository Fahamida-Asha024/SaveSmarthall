import { request } from "./apiClient";

export async function getMaintenanceDashboard() {
  return request("/maintenance/dashboard");
}

export async function getMyTasks() {
  return request("/maintenance/tasks");
}

export async function getTaskDetails(id) {
  return request(`/maintenance/tasks/${id}`);
}

export async function updateTaskStatus(id, data) {
  return request(`/maintenance/tasks/${id}/status`, {
    method: "PATCH",
    body: data,
  });
}