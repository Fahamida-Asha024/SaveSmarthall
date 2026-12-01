import { request } from "./apiClient";

export async function getStudentDashboard() {
  return request("/student/dashboard");
}

export async function getMyComplaints() {
  return request("/student/complaints");
}

export async function submitComplaint({ title, category, priority, description, images = [] }) {
  const form = new FormData();
  form.append("title", title);
  form.append("category", category);
  form.append("priority", priority);
  form.append("description", description);
  images.forEach((file) => form.append("images", file));
  return request("/student/complaints", { method: "POST", body: form });
}

export async function getComplaintDetails(id) {
  return request(`/student/complaints/${id}`);
}