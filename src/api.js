/**
 * api.js — centralized Axios client talking to the Express backend.
 *
 * - Attaches the JWT from localStorage on every request
 * - Intercepts 401 to force logout
 */
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",   // Express server
  headers: { "Content-Type": "application/json" },
});

// Attach token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If backend says "unauthorized", clear session and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export default api;
