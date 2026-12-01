import { request } from "./apiClient";

export async function login(email, password) {
  return request("/auth/login", { method: "POST", body: { email, password } });
}

export async function register(data) {
  return request("/auth/register", { method: "POST", body: data });
}