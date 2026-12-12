import api from "./http";

export const authApi = {
  login: (data) => api.post("/auth/login", data),
  signup: (data) => api.post("/auth/signup", data),
  me: () => api.get("/auth/me"),
};
