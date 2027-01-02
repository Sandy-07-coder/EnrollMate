import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import findConflictingCourses from '../utils/findConfictingCourse';
import hasSameSubjects from '../utils/hasSameSubject';
import filterByFreeDaysAndTimes from '../utils/filterByFreeDaysAndTimes';
import findSubjectDetails from '../utils/findSubjectDetails';
import { generateTimetables } from '../utils/generateTimetables';

const DEFAULT_PREFERENCES = {
    freeDays: [],
    freeTimes: [],
    facultyBySubject: {},
    strictMode: false,
};

export const useCourseStore = create(
    persist(
        (set, get) => ({
            // === State ===
            courses: [],
            selectedCourses: [],
            searchedCourses: [],
            subjectDetails: [],
            filterOptions: {
                days: [],
                times: [],
                notConflict: false,
                notSameSubject: false
            },
            filteredCourses: [],
            coursesByName: [],

            // === Generator (Case 3) State ===
            mode: 'wizard', // 'wizard' | 'manual'
            step: 1,        // 1 | 2 | 3
            lockedSubjects: [], // [{ courseName, pinnedSectionId: null | uniqueId }]
            preferences: { ...DEFAULT_PREFERENCES },
            generatedOptions: [],
            generatorFeasibility: null,
            generatorTruncated: false,
            activeOptionIndex: 0,

            // Set courses directly (for manual data loading)
            setCourses: (courses) => {
                if (Array.isArray(courses)) {
                    const availableNames = new Set(courses.map(c => c.courseName));
                    const { lockedSubjects, selectedCourses } = get();
                    const keptLocked = lockedSubjects.filter(item => availableNames.has(item.courseName));
                    const keptSelected = selectedCourses.filter(c => courses.some(n => n.uniqueId === c.uniqueId));
                    set({
                        courses,
                        selectedCourses: keptSelected,
                        lockedSubjects: keptLocked,
                        generatedOptions: [],
                        generatorFeasibility: null,
                        generatorTruncated: false,
                        activeOptionIndex: 0,
                        step: 1,
                        mode: 'wizard',
                    });
                }
            },

            // Search by courseName, staff, or uniqueId
            searchCourses: (query) => {
                const q = query.toLowerCase();
                const { courses } = get();

                const results = courses.filter(course =>
                    course.courseName.toLowerCase().includes(q) ||
                    course.staff.toLowerCase().includes(q) ||
                    course.uniqueId.toLowerCase().includes(q)
                );

                set({ searchedCourses: results });
            },

            // Clear search results
            removeSearchedCourses: () => set({ searchedCourses: [] }),

            // Add a course to selectedCourses (prevent duplicates)
            addSelectedCourses: (uniqueId) => {
                const { courses, selectedCourses } = get();
                const course = courses.find(c => c.uniqueId === uniqueId);
                if (!course) return { isError: true, message: "Course not found" };

                // prevent duplicates
                const alreadySelected = selectedCourses.some(c => c.uniqueId === uniqueId);
                if (alreadySelected) return { isDuplicate: true }

                // prevent same subjects

                const isSameSubjects = hasSameSubjects(course, selectedCourses);
                if (isSameSubjects) return { isSameSubjects: true }

                // find all conflicts
                const conflicts = findConflictingCourses(course, selectedCourses);

                if (conflicts.length > 0) {
                    const message = conflicts.map(c => c.message).join('\n');

                    return {
                        isConflict: true,
                        conflicts: conflicts,
                        message: `Cannot add "${course.courseName} due to conflicts:\n\n${message} "`
                    }
                }

                set({ selectedCourses: [...selectedCourses, course] });
                return { isConflict: false, isDuplicate: false, isSameSubjects: false };
            },

            removeSelectedCourse: (uniqueId) => {
                const { selectedCourses } = get();
                const filtered = selectedCourses.filter(c => c.uniqueId !== uniqueId);
                set({ selectedCourses: filtered });
            },

            // Get Subject details

            getSubjectDetails: (courses) => {

                const subjectDetails = findSubjectDetails(courses);
                set({ subjectDetails: subjectDetails });
            },

            // Filtering Courses

            filterCourses: () => {
                const { courses, selectedCourses, filterOptions } = get();
                const { days, times, notConflict, notSameSubject } = filterOptions;

                let filteredCourses = filterByFreeDaysAndTimes(days, courses, times);

                // Apply conflict filter if enabled
                if (notConflict) {
                    filteredCourses = filteredCourses.filter((course) =>
                        findConflictingCourses(course, selectedCourses).length === 0
                    );
                }

                if(notSameSubject){
                    filteredCourses = filteredCourses.filter((course) =>
                        !hasSameSubjects(course, selectedCourses)
                    );
                }

                set({ filteredCourses: filteredCourses });

            },

            // Set filter options
            setFilterOptions: (days, times, notConflict, notSameSubject = false) => {
                set({ filterOptions: { days, times, notConflict, notSameSubject } });
            },

            getCourseByName: (courseName) => {
                const { filteredCourses } = get();
                const courseByName = filteredCourses.filter(course => course.courseName === courseName);
                set({ courseByName: courseByName });
            },

            // === Generator (Case 3) Actions ===
            setMode: (mode) => set({ mode }),

            setStep: (step) => set({ step }),

            toggleLockSubject: (courseName) => {
                const { lockedSubjects } = get();
                const exists = lockedSubjects.some(item => item.courseName === courseName);
                if (exists) {
                    const nextLocked = lockedSubjects.filter(item => item.courseName !== courseName);
                    const nextPrefs = { ...get().preferences, facultyBySubject: { ...get().preferences.facultyBySubject } };
                    delete nextPrefs.facultyBySubject[courseName];
                    set({
                        lockedSubjects: nextLocked,
                        preferences: nextPrefs,
                        generatedOptions: [],
                        activeOptionIndex: 0,
                    });
                } else {
                    set({
                        lockedSubjects: [...lockedSubjects, { courseName, pinnedSectionId: null }],
                        generatedOptions: [],
                        activeOptionIndex: 0,
                    });
                }
            },

            pinSection: (courseName, uniqueId) => {
                const { lockedSubjects } = get();
                const exists = lockedSubjects.some(item => item.courseName === courseName);
                const nextLocked = exists
                    ? lockedSubjects.map(item =>
                        item.courseName === courseName
                            ? { ...item, pinnedSectionId: item.pinnedSectionId === uniqueId ? null : uniqueId }
                            : item
                    )
                    : [...lockedSubjects, { courseName, pinnedSectionId: uniqueId }];
                set({
                    lockedSubjects: nextLocked,
                    generatedOptions: [],
                    activeOptionIndex: 0,
                });
            },

            clearLockedSubjects: () => set({
                lockedSubjects: [],
                preferences: { ...DEFAULT_PREFERENCES },
                generatedOptions: [],
                generatorFeasibility: null,
                generatorTruncated: false,
                activeOptionIndex: 0,
                step: 1,
            }),

            toggleFreeDay: (day) => {
                const { preferences } = get();
                const freeDays = preferences.freeDays.includes(day)
                    ? preferences.freeDays.filter(d => d !== day)
                    : [...preferences.freeDays, day];
                set({ preferences: { ...preferences, freeDays } });
            },

            toggleFreeTime: (time) => {
                const { preferences } = get();
                const freeTimes = preferences.freeTimes.includes(time)
                    ? preferences.freeTimes.filter(t => t !== time)
                    : [...preferences.freeTimes, time];
                set({ preferences: { ...preferences, freeTimes } });
            },

            toggleFacultyPref: (courseName, staffName) => {
                const { preferences } = get();
                const currentList = preferences.facultyBySubject[courseName] || [];
                const nextList = currentList.includes(staffName)
                    ? currentList.filter(s => s !== staffName)
                    : [...currentList, staffName];
                const nextFacultyMap = { ...preferences.facultyBySubject };
                if (nextList.length === 0) {
                    delete nextFacultyMap[courseName];
                } else {
                    nextFacultyMap[courseName] = nextList;
                }
                set({ preferences: { ...preferences, facultyBySubject: nextFacultyMap } });
            },

            clearFacultyPrefs: (courseName) => {
                const { preferences } = get();
                const nextFacultyMap = { ...preferences.facultyBySubject };
                delete nextFacultyMap[courseName];
                set({ preferences: { ...preferences, facultyBySubject: nextFacultyMap } });
            },

            setStrictMode: (strictMode) => {
                const { preferences } = get();
                set({ preferences: { ...preferences, strictMode } });
            },

            resetPreferences: () => set({ preferences: { ...DEFAULT_PREFERENCES } }),

            runGenerator: () => {
                const { courses, lockedSubjects, preferences } = get();
                const result = generateTimetables(courses, lockedSubjects, preferences);
                set({
                    generatedOptions: result.options,
                    generatorFeasibility: result.feasibility,
                    generatorTruncated: result.truncated,
                    activeOptionIndex: 0,
                    step: 3,
                });
                return result;
            },

            setActiveOptionIndex: (index) => {
                const { generatedOptions } = get();
                if (index < 0 || index >= generatedOptions.length) return;
                set({ activeOptionIndex: index });
            },

            applyGeneratedOption: (index) => {
                const { generatedOptions, activeOptionIndex } = get();
                const target = generatedOptions[index ?? activeOptionIndex];
                if (!target) return false;
                set({
                    selectedCourses: target.courses,
                    mode: 'manual',
                });
                return true;
            },

            hydrateFromList: (courseNames, preferences, autoGenerate = false) => {
                const { courses } = get();
                const lockedSubjects = courseNames.map((courseName) => ({
                    courseName,
                    pinnedSectionId: null,
                }));
                const nextPrefs = {
                    freeDays: [...(preferences?.freeDays || [])],
                    freeTimes: [...(preferences?.freeTimes || [])],
                    facultyBySubject: { ...(preferences?.facultyBySubject || {}) },
                    strictMode: Boolean(preferences?.strictMode),
                };

                if (autoGenerate && lockedSubjects.length > 0) {
                    const result = generateTimetables(courses, lockedSubjects, nextPrefs);
                    set({
                        lockedSubjects,
                        preferences: nextPrefs,
                        generatedOptions: result.options,
                        generatorFeasibility: result.feasibility,
                        generatorTruncated: result.truncated,
                        activeOptionIndex: 0,
                        mode: 'wizard',
                        step: result.feasibility.possible && result.feasibility.exactPossible ? 3 : 2,
                    });
                    return result;
                }

                set({
                    lockedSubjects,
                    preferences: nextPrefs,
                    generatedOptions: [],
                    generatorFeasibility: null,
                    generatorTruncated: false,
                    activeOptionIndex: 0,
                    mode: 'wizard',
                    step: 2,
                });
                return null;
            },

        }),

        {
            name: "course-storage", // localStorage key
            partialize: (state) => ({
                courses: state.courses,
                selectedCourses: state.selectedCourses,
                lockedSubjects: state.lockedSubjects,
                preferences: state.preferences,
            }),
        }
    )
);
