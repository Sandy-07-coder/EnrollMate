import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiError(err, fallback = "Something went wrong") {
  return err?.response?.data?.error || err?.message || fallback;
}
