import api from "./client";

export const authApi = {
  login: (credentials) => api.post("/auth/login", credentials),
  register: (form) => api.post("/auth/register", form),
  verifyEmail: (payload) => api.post("/auth/verify-email", payload),
  resendVerification: (email) =>
    api.post("/auth/resend-verification", null, { params: { email } }),
};
