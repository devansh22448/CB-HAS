import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = window.sessionStorage.getItem("careflow.token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new Event("careflow:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function getApiError(error, fallback = "Something went wrong. Please try again.") {
  const apiError = error.response?.data?.error;
  if (apiError && apiError.toLowerCase() !== "internal server error") {
    return apiError;
  }

  const isProxyFailure =
    error.response?.status === 500 &&
    error.response.headers["content-type"]?.includes("text/plain");
  if (!error.response || [502, 503, 504].includes(error.response.status) || isProxyFailure) {
    return "Can't reach the hospital service. Start the backend and check BACKEND_URL in frontend/.env.";
  }

  if (error.response.status >= 500) {
    return "The hospital server couldn't complete your request. The database may be unavailable. Your form details are still here; please retry later.";
  }

  return fallback;
}
