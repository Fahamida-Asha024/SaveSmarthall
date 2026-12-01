
import { request } from "./apiClient";

// ===============================
// LOGIN
// ===============================

export async function login(email, password) {
  return request("/auth/login", { method: "POST", body: { email, password } });
}

export async function register(data) {
  return request("/auth/register", { method: "POST", body: data });
}
