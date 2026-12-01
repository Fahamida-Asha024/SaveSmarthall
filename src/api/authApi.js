
import { request } from "./apiClient";

// ===============================
// LOGIN
// ===============================

export async function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: {
      email,
      password,
    },
  });
}

// ===============================
// REQUEST REGISTRATION OTP
// ===============================

export async function requestRegistrationOtp(studentId, email) {
  return request("/auth/register/request-otp", {
    method: "POST",
    body: {
      studentId,
      email,
    },
  });
}

// ===============================
// VERIFY REGISTRATION OTP
// ===============================

export async function verifyRegistrationOtp(studentId, email, otp) {
  return request("/auth/register/verify-otp", {
    method: "POST",
    body: {
      studentId,
      email,
      otp,
    },
  });
}

// ===============================
// REGISTER STUDENT
// ===============================

export async function registerStudent(registrationData) {
  return request("/auth/register", {
    method: "POST",
    body: registrationData,
  });
}
