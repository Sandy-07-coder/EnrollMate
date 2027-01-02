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
