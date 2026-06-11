import axios from "axios";
import { DEMO_ACCOUNTS } from "./demoAccounts";
import { getToken, getUser, saveSession } from "./session";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000",
});

const refreshDemoSession = async () => {
  const currentUser = getUser();

  if (!currentUser?.role || !DEMO_ACCOUNTS[currentUser.role]) {
    return null;
  }

  const credentials = DEMO_ACCOUNTS[currentUser.role];
  const response = await axios.post(`${api.defaults.baseURL}/api/auth/login`, {
    email: credentials.email,
    password: credentials.password,
    role: currentUser.role,
  });

  saveSession(response.data);
  return response.data.token;
};

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || "";
    const isAuthRoute = requestUrl.includes("/api/auth/login") || requestUrl.includes("/api/auth/google") || requestUrl.includes("/api/auth/me");

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry || isAuthRoute) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const refreshedToken = await refreshDemoSession();

      if (!refreshedToken) {
        return Promise.reject(error);
      }

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      return Promise.reject(error);
    }
  }
);

export default api;
