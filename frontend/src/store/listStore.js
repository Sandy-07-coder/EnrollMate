import { create } from "zustand";
import { persist } from "zustand/middleware";

const DEFAULT_PREFERENCES = {
  freeDays: [],
  freeTimes: [],
  facultyByCourse: {},
  strictMode: false,
};

function makeId() {
  const rand = Math.random().toString(36).slice(2, 6);
  return `list_${Date.now()}_${rand}`;
}

function uniqueName(rawName, existingLists, excludeId = null) {
  const base = String(rawName || "My List").trim().slice(0, 60) || "My List";
  const taken = new Set(
    existingLists
      .filter((l) => l.id !== excludeId)
      .map((l) => l.name.trim().toLowerCase())
  );
  if (!taken.has(base.toLowerCase())) return base;
  let i = 2;
  while (taken.has(`${base} (${i})`.toLowerCase())) i++;
  return `${base} (${i})`;
}

export function buildSnapshotFromCourseStore(camuCourses, lockedSubjects, preferences) {
  const courses = [];
  const facultyByCourse = {};

  for (const item of lockedSubjects || []) {
    const sample = (camuCourses || []).find((c) => c.courseName === item.courseName);
    const uidParts = String(sample?.uniqueId || "").split("_");
    const camuCode = (sample?.courseCode || uidParts[1] || "").trim().toUpperCase() || null;
    const displayName = (sample?.displayName || item.courseName).trim();
    const courseCode =
      camuCode || displayName.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 24);

    // Heuristic: retain code_19 / code_24 explicitly based on prefix when available
    const is19 = camuCode && /^(19|22)/.test(camuCode);
    const code19 = is19 ? camuCode : null;
    const code24 = camuCode && !is19 ? camuCode : null;

    courses.push({
      courseCode,
      code_19: code19,
      code_24: code24,
      displayName,
      credits: sample?.credits || 0,
      category: sample?.category || null,
    });

    const facPrefs = preferences?.facultyBySubject?.[item.courseName];
    if (Array.isArray(facPrefs) && facPrefs.length > 0) {
      facultyByCourse[courseCode] = [...facPrefs];
    }
  }

  return {
    courses,
    preferences: {
      freeDays: [...(preferences?.freeDays || [])],
      freeTimes: [...(preferences?.freeTimes || [])],
      facultyByCourse,
      strictMode: Boolean(preferences?.strictMode),
    },
  };
}

export const useListStore = create(
  persist(
    (set, get) => ({
      savedLists: [],
      editingListId: null,
      draftList: null, // { id: null | string, name: string, courses: [], preferences: {...} }

      createList: ({ name, courses, preferences }) => {
        const { savedLists } = get();
        const now = Date.now();
        const newList = {
          id: makeId(),
          name: uniqueName(name, savedLists),
          createdAt: now,
          updatedAt: now,
          courses: [...(courses || [])],
          preferences: {
            freeDays: [...(preferences?.freeDays || [])],
            freeTimes: [...(preferences?.freeTimes || [])],
            facultyByCourse: { ...(preferences?.facultyByCourse || {}) },
            strictMode: Boolean(preferences?.strictMode),
          },
        };
        set({ savedLists: [newList, ...savedLists] });
        return newList;
      },

      updateList: (id, patch) => {
        const { savedLists } = get();
        const now = Date.now();
        const next = savedLists.map((list) => {
          if (list.id !== id) return list;
          return {
            ...list,
            ...(patch.name !== undefined ? { name: uniqueName(patch.name, savedLists, id) } : {}),
            ...(patch.courses !== undefined ? { courses: [...patch.courses] } : {}),
            ...(patch.preferences !== undefined
              ? {
                  preferences: {
                    freeDays: [...(patch.preferences.freeDays || [])],
                    freeTimes: [...(patch.preferences.freeTimes || [])],
                    facultyByCourse: { ...(patch.preferences.facultyByCourse || {}) },
                    strictMode: Boolean(patch.preferences.strictMode),
                  },
                }
              : {}),
            updatedAt: now,
          };
        });
        set({ savedLists: next });
        return next.find((l) => l.id === id) || null;
      },

      renameList: (id, name) => {
        return get().updateList(id, { name });
      },

      duplicateList: (id) => {
        const { savedLists } = get();
        const src = savedLists.find((l) => l.id === id);
        if (!src) return null;
        return get().createList({
          name: `${src.name} (Copy)`,
          courses: src.courses.map((c) => ({ ...c })),
          preferences: {
            ...src.preferences,
            freeDays: [...(src.preferences?.freeDays || [])],
            freeTimes: [...(src.preferences?.freeTimes || [])],
            facultyByCourse: Object.fromEntries(
              Object.entries(src.preferences?.facultyByCourse || {}).map(([k, v]) => [k, [...v]])
            ),
          },
        });
      },

      deleteList: (id) => {
        const { savedLists, editingListId } = get();
        set({
          savedLists: savedLists.filter((l) => l.id !== id),
          ...(editingListId === id ? { editingListId: null } : {}),
        });
      },

      importList: (parsedData) => {
        return get().createList({
          name: parsedData.name,
          courses: parsedData.courses,
          preferences: parsedData.preferences,
        });
      },

      setEditingListId: (id) => set({ editingListId: id }),

      // === Pre-load draft editing (when CAMU courses aren't loaded yet) ===
      startNewDraft: () =>
        set({
          editingListId: null,
          draftList: {
            id: null,
            name: "",
            courses: [],
            preferences: { ...DEFAULT_PREFERENCES, facultyByCourse: {} },
          },
        }),

      startEditDraft: (list) =>
        set({
          editingListId: list.id,
          draftList: {
            id: list.id,
            name: list.name,
            courses: list.courses.map((c) => ({ ...c })),
            preferences: {
              freeDays: [...(list.preferences?.freeDays || [])],
              freeTimes: [...(list.preferences?.freeTimes || [])],
              facultyByCourse: Object.fromEntries(
                Object.entries(list.preferences?.facultyByCourse || {}).map(([k, v]) => [k, [...v]])
              ),
              strictMode: Boolean(list.preferences?.strictMode),
            },
          },
        }),

      closeDraft: () => set({ draftList: null }),

      toggleDraftCourse: (course) => {
        const { draftList } = get();
        if (!draftList) return;
        const exists = draftList.courses.some((c) => c.courseCode === course.courseCode);
        if (exists) {
          const nextCourses = draftList.courses.filter((c) => c.courseCode !== course.courseCode);
          const nextFac = { ...draftList.preferences.facultyByCourse };
          delete nextFac[course.courseCode];
          set({
            draftList: {
              ...draftList,
              courses: nextCourses,
              preferences: { ...draftList.preferences, facultyByCourse: nextFac },
            },
          });
        } else {
          set({
            draftList: {
              ...draftList,
              courses: [...draftList.courses, { ...course }],
            },
          });
        }
      },

      toggleDraftFreeDay: (day) => {
        const { draftList } = get();
        if (!draftList) return;
        const cur = draftList.preferences.freeDays;
        const freeDays = cur.includes(day) ? cur.filter((d) => d !== day) : [...cur, day];
        set({
          draftList: {
            ...draftList,
            preferences: { ...draftList.preferences, freeDays },
          },
        });
      },

      toggleDraftFreeTime: (slot) => {
        const { draftList } = get();
        if (!draftList) return;
        const cur = draftList.preferences.freeTimes;
        const freeTimes = cur.includes(slot) ? cur.filter((t) => t !== slot) : [...cur, slot];
        set({
          draftList: {
            ...draftList,
            preferences: { ...draftList.preferences, freeTimes },
          },
        });
      },

      addDraftFacultyTag: (courseCode, tag) => {
        const { draftList } = get();
        const clean = String(tag || "").trim();
        if (!draftList || !clean) return;
        const cur = draftList.preferences.facultyByCourse[courseCode] || [];
        if (cur.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
        set({
          draftList: {
            ...draftList,
            preferences: {
              ...draftList.preferences,
              facultyByCourse: {
                ...draftList.preferences.facultyByCourse,
                [courseCode]: [...cur, clean],
              },
            },
          },
        });
      },

      removeDraftFacultyTag: (courseCode, tag) => {
        const { draftList } = get();
        if (!draftList) return;
        const cur = draftList.preferences.facultyByCourse[courseCode] || [];
        const nextList = cur.filter((t) => t !== tag);
        const nextMap = { ...draftList.preferences.facultyByCourse };
        if (nextList.length === 0) delete nextMap[courseCode];
        else nextMap[courseCode] = nextList;
        set({
          draftList: {
            ...draftList,
            preferences: {
              ...draftList.preferences,
              facultyByCourse: nextMap,
            },
          },
        });
      },

      setDraftStrictMode: (strictMode) => {
        const { draftList } = get();
        if (!draftList) return;
        set({
          draftList: {
            ...draftList,
            preferences: { ...draftList.preferences, strictMode },
          },
        });
      },
    }),
    {
      name: "enrollmate-lists",
      partialize: (state) => ({
        savedLists: state.savedLists,
      }),
    }
  )
);
