export const loginUser = (token) => {
  localStorage.setItem("access_token", token);
};

export const logoutUser = () => {
  localStorage.removeItem("access_token");
  window.location.href = "/login";
};

export const isAuthenticated = () => {
  return !!localStorage.getItem("access_token");
};

export const getAuthErrorMessage = (error, fallback) => {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail[0]?.msg || fallback;
  return fallback;
};
