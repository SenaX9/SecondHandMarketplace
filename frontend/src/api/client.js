import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const email = sessionStorage.getItem("email");
  const password = sessionStorage.getItem("password");

  if (email && password) {
    config.headers.Authorization = `Basic ${btoa(`${email}:${password}`)}`;
  }

  return config;
});

export function saveCredentials(email, password, role, name = email) {
  const userPayload = { email, role, name };

  sessionStorage.setItem("email", email);
  sessionStorage.setItem("password", password);
  sessionStorage.setItem("user", JSON.stringify(userPayload));

  if (role === "ADMIN") {
    sessionStorage.setItem("adminUser", JSON.stringify(userPayload));
  } else {
    sessionStorage.removeItem("adminUser");
  }
}

export function clearCredentials() {
  sessionStorage.removeItem("email");
  sessionStorage.removeItem("password");
  sessionStorage.removeItem("user");
  sessionStorage.removeItem("adminUser");
}

export default api;
