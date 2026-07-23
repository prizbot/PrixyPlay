import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  register: (payload) => api.post("/api/auth/register", payload),
  login: (payload) => api.post("/api/auth/login", payload),
  me: () => api.get("/api/auth/me"),
};

export const roomsApi = {
  create: (gameType = "bingo") => api.post("/api/rooms/create", { game_type: gameType }),
  join: (code) => api.post("/api/rooms/join", { code }),
  get: (code) => api.get(`/api/rooms/${code}`),
};

export const usersApi = {
  profile: () => api.get("/api/users/profile"),
};

export default api;
