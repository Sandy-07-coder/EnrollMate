import { create } from "zustand";
import { api, getApiError } from "../api/client";

export const useCreditsStore = create((set, get) => ({
  linked: false,
  verificationStatus: null,
  profile: null,
  summary: null,
  loading: false,
  error: null,
  pendingCategoryFilter: null,

  setPendingCategoryFilter: (cat) => set({ pendingCategoryFilter: cat }),

  fetchSummary: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get("/credits/summary");
      set({
        linked: Boolean(data.linked),
        verificationStatus: data.verification_status || null,
        profile: data.profile || null,
        summary: data.summary || null,
        loading: false,
      });
      return { ok: true, data };
    } catch (err) {
      set({ loading: false, error: getApiError(err, "Could not load credits") });
      return { ok: false, error: getApiError(err) };
    }
  },

  addCourseOverride: async (sem, course_code) => {
    try {
      await api.post("/credits/courses", { sem, course_code });
      await get().fetchSummary();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getApiError(err, "Could not add course") };
    }
  },

  removeCourseOverride: async (courseCode) => {
    try {
      await api.delete(`/credits/courses/${encodeURIComponent(courseCode)}`);
      await get().fetchSummary();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getApiError(err, "Could not remove course") };
    }
  },

  confirmSemester: async (sem) => {
    try {
      await api.post("/credits/confirm-semester", { sem });
      await get().fetchSummary();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getApiError(err, "Could not confirm semester") };
    }
  },

  resetCredits: () =>
    set({
      linked: false,
      verificationStatus: null,
      profile: null,
      summary: null,
      error: null,
      pendingCategoryFilter: null,
    }),
}));
