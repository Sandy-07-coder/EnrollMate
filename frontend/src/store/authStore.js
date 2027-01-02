import { create } from "zustand";
import { api, getApiError } from "../api/client";

export const useAuthStore = create((set) => ({
  user: null,
  initialized: false,
  loading: false,

  fetchMe: async () => {
    try {
      const { data } = await api.get("/auth/me");
      set({ user: data.user || null, initialized: true });
      return data.user || null;
    } catch {
      set({ user: null, initialized: true });
      return null;
    }
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      const { data } = await api.post("/auth/login", { email, password });
      set({ user: data.user, loading: false });
      return { ok: true, user: data.user };
    } catch (err) {
      set({ loading: false });
      return {
        ok: false,
        error: getApiError(err, "Login failed"),
        code: err?.response?.data?.code,
      };
    }
  },

  register: async (email, password) => {
    set({ loading: true });
    try {
      const { data } = await api.post("/auth/register", { email, password });
      set({ loading: false });
      return { ok: true, message: data.message };
    } catch (err) {
      set({ loading: false });
      return { ok: false, error: getApiError(err, "Sign up failed") };
    }
  },

  googleLogin: async (idToken) => {
    set({ loading: true });
    try {
      const { data } = await api.post("/auth/google", { idToken });
      set({ user: data.user, loading: false });
      return { ok: true, user: data.user };
    } catch (err) {
      set({ loading: false });
      return { ok: false, error: getApiError(err, "Google sign-in failed") };
    }
  },

  resendVerification: async (email) => {
    try {
      const { data } = await api.post("/auth/resend-verification", { email });
      return { ok: true, message: data.message };
    } catch (err) {
      return { ok: false, error: getApiError(err, "Could not resend email") };
    }
  },

  forgotPassword: async (email) => {
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      return { ok: true, message: data.message };
    } catch (err) {
      return { ok: false, error: getApiError(err, "Request failed") };
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear client state regardless
    }
    set({ user: null });
  },

  setUser: (user) => set({ user }),
}));
