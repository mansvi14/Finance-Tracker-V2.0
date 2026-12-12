import api from "./http";

export const authApi = {
  login: (data) => api.post("/api/auth/login", data),
  signup: (data) => api.post("/api/auth/signup", data),
  me: () => api.get("/api/auth/me"),
};
