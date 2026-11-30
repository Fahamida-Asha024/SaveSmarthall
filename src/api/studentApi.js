import { request } from "./apiClient";

export async function getStudentDashboard() {
  return request("/student/dashboard");
}

export async function getMyComplaints() {
  return request("/student/complaints");
}

export async function submitComplaint(data) {
  return request("/student/complaints", { method: "POST", body: data });
}
export async function getComplaintDetails(id) {
  return request(`/student/complaints/${id}`);
}