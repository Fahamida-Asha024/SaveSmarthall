import { request } from "./apiClient";

export async function getMyProfile() {
  return request("/profile");
}

export async function updateMyProfile(data) {
  return request("/profile", { method: "PUT", body: data });
}