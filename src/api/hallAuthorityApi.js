import { request } from "./apiClient";

export async function getAuthorityDashboard() {
  return request("/authority/dashboard");
}

export async function getHallComplaints() {
  return request("/authority/complaints");
}

export async function getComplaintDetails(id) {
  return request(`/authority/complaints/${id}`);
}


export async function getMaintenanceStaff() {
  return request("/authority/staff");
}


export async function assignWork(complaintId, data) {
  return request(`/authority/complaints/${complaintId}/assign`, {
    method: "PATCH",
    body: data,
  });
}