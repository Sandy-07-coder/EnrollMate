import { doSlotsOverlap, parseTimeSlot } from "./timeSlots.js";

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_PREFERENCES = {
  freeDays: [],
  freeTimes: [],
  facultyBySubject: {},
  strictMode: false,
};

function sectionsOverlap(a, b) {
  if (!a?.slots?.length || !b?.slots?.length) return false;
  for (const s1 of a.slots) {
    for (const s2 of b.slots) {
      if (s1.day === s2.day && doSlotsOverlap(s1.time, s2.time)) {
        return true;
      }
    }
  }
  return false;
}

function getFacultyRankScore(rank) {
  if (rank === 0) return 20;
  if (rank === 1) return 12;
  return 6;
}

function scoreSectionLocal(section, subjectPrefs, freeDaysSet, freeTimes) {
  let score = 0;

  if (subjectPrefs.length > 0) {
    const rank = subjectPrefs.indexOf(section.staff);
    score += rank !== -1 ? getFacultyRankScore(rank) : -10;
  }

  let violatesFreeDay = false;
  let violatesFreeTime = false;

  for (const slot of section.slots || []) {
    if (freeDaysSet.has(slot.day)) violatesFreeDay = true;
    for (const freeTime of freeTimes) {
      if (doSlotsOverlap(slot.time, freeTime)) {
        violatesFreeTime = true;
      }
    }
  }

  if (violatesFreeDay) score -= 30;
  if (violatesFreeTime) score -= 15;

  return { score, violatesFreeDay, violatesFreeTime };
}

function computeGaps(selectedSections) {
  const byDay = new Map();

  for (const section of selectedSections) {
    for (const slot of section.slots || []) {
      const { start, end } = parseTimeSlot(slot.time);
      if (end <= start) continue;
      if (!byDay.has(slot.day)) byDay.set(slot.day, []);
      byDay.get(slot.day).push({ start, end });
    }
  }

  let totalGaps = 0;
  for (const intervals of byDay.values()) {
    intervals.sort((a, b) => a.start - b.start);
    for (let i = 1; i < intervals.length; i++) {
      const prevEnd = intervals[i - 1].end;
      const currStart = intervals[i].start;
      if (currStart > prevEnd) {
        // Do not penalize the built-in 12:00 - 13:00 lunch break
        const lunchStart = Math.max(prevEnd, 12);
        const lunchEnd = Math.min(currStart, 13);
        const lunchOverlap = Math.max(0, lunchEnd - lunchStart);
        totalGaps += currStart - prevEnd - lunchOverlap;
      }
    }
  }

  return totalGaps;
}

function evaluateCombo(selectedSections, prefs) {
  const freeDays = prefs.freeDays || [];
  const freeTimes = prefs.freeTimes || [];
  const facultyBySubject = prefs.facultyBySubject || {};

  const busyDays = new Set();
  const violatedDays = new Set();
  const violatedTimes = new Set();
  const violations = [];
  let score = 0;

  for (const section of selectedSections) {
    const subjectPrefs = facultyBySubject[section.courseName] || [];
    if (subjectPrefs.length > 0) {
      const rank = subjectPrefs.indexOf(section.staff);
      if (rank !== -1) {
        score += getFacultyRankScore(rank);
      } else {
        score -= 10;
        violations.push({
          type: "faculty",
          subject: section.displayName || section.courseName,
          detail: `${section.displayName || section.courseName}: ${section.staff} (outside preferred)`,
        });
      }
    }

    for (const slot of section.slots || []) {
      busyDays.add(slot.day);
      if (freeDays.includes(slot.day)) {
        violatedDays.add(slot.day);
      }
      for (const ft of freeTimes) {
        if (doSlotsOverlap(slot.time, ft)) {
          violatedTimes.add(ft);
        }
      }
    }
  }

  for (const day of freeDays) {
    if (violatedDays.has(day)) {
      score -= 30;
      violations.push({
        type: "freeDay",
        detail: `Uses ${day.substring(0, 3)}`,
      });
    } else {
      score += 30;
    }
  }

  for (const ft of freeTimes) {
    if (violatedTimes.has(ft)) {
      score -= 15;
      violations.push({
        type: "freeTime",
        detail: `Uses ${ft} slot`,
      });
    } else {
      score += 15;
    }
  }

  const totalGaps = computeGaps(selectedSections);
  score -= totalGaps * 2;

  const freeDaysAchieved = ALL_DAYS.filter((d) => !busyDays.has(d));
  const totalCredits = selectedSections.reduce((sum, c) => sum + (c.credits || 0), 0);
  const id = selectedSections
    .map((c) => c.uniqueId)
    .sort()
    .join("|");

  return {
    id,
    courses: selectedSections,
    score,
    exactMatch: violations.length === 0,
    violations,
    metrics: {
      freeDaysAchieved,
      totalGaps,
      totalCredits,
    },
  };
}

function sectionMatchesAllPrefs(section, freeDaysSet, freeTimes, facultyPrefs) {
  if (facultyPrefs.length > 0 && !facultyPrefs.includes(section.staff)) {
    return false;
  }
  for (const slot of section.slots || []) {
    if (freeDaysSet.has(slot.day)) return false;
    for (const ft of freeTimes) {
      if (doSlotsOverlap(slot.time, ft)) return false;
    }
  }
  return true;
}

function hasJointSolution(subjectPools, maxNodes = 15000) {
  if (subjectPools.some((pool) => pool.length === 0)) return false;
  const ordered = [...subjectPools].sort((a, b) => a.length - b.length);
  const current = [];
  let nodes = 0;
  let found = false;

  function dfs(idx) {
    if (found || nodes >= maxNodes) return;
    if (idx === ordered.length) {
      found = true;
      return;
    }
    const pool = ordered[idx];
    for (let i = 0; i < pool.length; i++) {
      nodes++;
      if (nodes >= maxNodes) return;
      const cand = pool[i];
      let clash = false;
      for (let j = 0; j < current.length; j++) {
        if (sectionsOverlap(cand, current[j])) {
          clash = true;
          break;
        }
      }
      if (clash) continue;
      current.push(cand);
      dfs(idx + 1);
      if (found) return;
      current.pop();
    }
  }

  dfs(0);
  return found;
}

function buildFilteredPools(courses, lockedSubjects, prefs, bySubject) {
  const freeDaysSet = new Set(prefs.freeDays || []);
  const freeTimes = prefs.freeTimes || [];
  const facultyBySubject = prefs.facultyBySubject || {};

  return (lockedSubjects || []).map((item) => {
    const info = bySubject[item.courseName];
    const allSections = (courses || []).filter((c) => c.courseName === item.courseName);
    const basePool = info?.pinnedSection ? [info.pinnedSection] : allSections;
    const facultyPrefs = facultyBySubject[item.courseName] || [];
    const filtered = basePool.filter((sec) =>
      sectionMatchesAllPrefs(sec, freeDaysSet, freeTimes, facultyPrefs)
    );
    return {
      courseName: item.courseName,
      displayName: allSections[0]?.displayName || item.courseName,
      basePool,
      filtered,
    };
  });
}

export function checkFeasibility(courses, lockedSubjects, rawPrefs = {}) {
  const prefs = { ...DEFAULT_PREFERENCES, ...rawPrefs };
  const freeDaysSet = new Set(prefs.freeDays || []);
  const freeTimes = prefs.freeTimes || [];
  const facultyBySubject = prefs.facultyBySubject || {};

  const bySubject = {};
  const pinnedList = [];

  for (const item of lockedSubjects || []) {
    const { courseName, pinnedSectionId } = item;
    const allSections = (courses || []).filter((c) => c.courseName === courseName);
    const availableFaculty = [...new Set(allSections.map((c) => c.staff).filter(Boolean))].sort();
    const facultyPrefs = facultyBySubject[courseName] || [];
    const pinnedSection = pinnedSectionId
      ? allSections.find((c) => c.uniqueId === pinnedSectionId) || null
      : null;

    const pool = pinnedSection ? [pinnedSection] : allSections;

    let facultyMatches = 0;
    let freeSlotMatches = 0;
    let matchingAllPrefs = 0;
    const blockedBy = new Set();

    for (const sec of pool) {
      const fOk = facultyPrefs.length === 0 || facultyPrefs.includes(sec.staff);
      const dayViolations = (sec.slots || []).filter((s) => freeDaysSet.has(s.day)).map((s) => s.day);
      const timeViolations = (sec.slots || []).flatMap((s) =>
        freeTimes.filter((ft) => doSlotsOverlap(s.time, ft))
      );
      const sOk = dayViolations.length === 0 && timeViolations.length === 0;

      if (fOk) facultyMatches++;
      if (sOk) freeSlotMatches++;
      if (fOk && sOk) matchingAllPrefs++;
    }

    if (matchingAllPrefs === 0 && pool.length > 0) {
      if (facultyPrefs.length > 0 && facultyMatches === 0) {
        blockedBy.add(`faculty:${facultyPrefs.join(", ")}`);
      }
      for (const day of freeDaysSet) {
        const survivesWithoutDay = pool.some((sec) =>
          (sec.slots || []).every((s) => s.day !== day)
        );
        if (survivesWithoutDay) blockedBy.add(`freeDay:${day.substring(0, 3)}`);
      }
      for (const ft of freeTimes) {
        const survivesWithoutTime = pool.some((sec) =>
          (sec.slots || []).every((s) => !doSlotsOverlap(s.time, ft))
        );
        if (survivesWithoutTime) blockedBy.add(`freeTime:${ft}`);
      }
      if (blockedBy.size === 0) {
        if (freeDaysSet.size > 0 || freeTimes.length > 0) blockedBy.add("freeSlots");
        if (facultyPrefs.length > 0) blockedBy.add("faculty");
      }
    }

    bySubject[courseName] = {
      totalSections: allSections.length,
      matchingAllPrefs,
      facultyMatches,
      freeSlotMatches,
      availableFaculty,
      pinnedSection,
      blockedBy: [...blockedBy],
      conflictReasons: [...blockedBy].map((r) =>
        r.replace("freeDay:", "").replace("freeTime:", "").replace("faculty:", "")
      ),
    };

    if (pinnedSection) {
      pinnedList.push(pinnedSection);
    }
  }

  // Detect hard conflicts among pinned sections right away
  const conflictingSubjects = new Set();
  for (let i = 0; i < pinnedList.length; i++) {
    for (let j = i + 1; j < pinnedList.length; j++) {
      if (sectionsOverlap(pinnedList[i], pinnedList[j])) {
        conflictingSubjects.add(pinnedList[i].displayName || pinnedList[i].courseName);
        conflictingSubjects.add(pinnedList[j].displayName || pinnedList[j].courseName);
      }
    }
  }

  // Flag subjects with 0 available sections
  for (const item of lockedSubjects || []) {
    if ((bySubject[item.courseName]?.totalSections || 0) === 0) {
      conflictingSubjects.add(item.courseName);
    }
  }

  const hardPossibleBase = conflictingSubjects.size === 0;
  const poolEntries = buildFilteredPools(courses, lockedSubjects, prefs, bySubject);
  const hasAnyPrefs =
    (prefs.freeDays?.length || 0) > 0 ||
    (prefs.freeTimes?.length || 0) > 0 ||
    Object.keys(prefs.facultyBySubject || {}).length > 0;

  // Check if ANY non-overlapping schedule exists even ignoring soft preferences
  const hardPossible =
    (lockedSubjects?.length || 0) === 0
      ? true
      : hardPossibleBase && hasJointSolution(poolEntries.map((e) => e.basePool));

  // Check if a JOINT exact-match timetable exists honoring ALL chosen preferences
  const exactPossible =
    (lockedSubjects?.length || 0) === 0
      ? true
      : hardPossible && hasJointSolution(poolEntries.map((e) => e.filtered));

  // When hard-possible but preferences jointly collide, identify conflicting pairs & per-course reasons
  const jointConflicts = [];
  const relaxHints = [];

  if (hardPossible && !exactPossible && hasAnyPrefs) {
    // 1. Pairwise conflicts under current filtered pools (when both individually non-empty)
    for (let i = 0; i < poolEntries.length; i++) {
      for (let j = i + 1; j < poolEntries.length; j++) {
        const a = poolEntries[i];
        const b = poolEntries[j];
        if (a.filtered.length === 0 || b.filtered.length === 0) continue;
        let hasValidPair = false;
        for (const sA of a.filtered) {
          for (const sB of b.filtered) {
            if (!sectionsOverlap(sA, sB)) {
              hasValidPair = true;
              break;
            }
          }
          if (hasValidPair) break;
        }
        if (!hasValidPair) {
          jointConflicts.push({
            subjects: [a.displayName, b.displayName],
            courseNames: [a.courseName, b.courseName],
            reason: `${a.displayName} & ${b.displayName} overlap`,
          });
        }
      }
    }

    // 2. Single-preference relax hints & attach affected day/time/faculty directly to each course
    const addReason = (courseName, reason) => {
      const entry = bySubject[courseName];
      if (!entry || !reason) return;
      if (!entry.conflictReasons.includes(reason)) {
        entry.conflictReasons.push(reason);
      }
    };

    for (const day of prefs.freeDays || []) {
      const relaxed = { ...prefs, freeDays: prefs.freeDays.filter((d) => d !== day) };
      const pools = buildFilteredPools(courses, lockedSubjects, relaxed, bySubject).map((e) => e.filtered);
      if (hasJointSolution(pools)) {
        const shortDay = day.substring(0, 3);
        relaxHints.push({ type: "freeDay", value: day, label: `Allow ${shortDay}` });
        for (const entry of poolEntries) {
          if (entry.basePool.some((sec) => (sec.slots || []).some((s) => s.day === day))) {
            addReason(entry.courseName, shortDay);
          }
        }
      }
    }
    for (const ft of prefs.freeTimes || []) {
      const relaxed = { ...prefs, freeTimes: prefs.freeTimes.filter((t) => t !== ft) };
      const pools = buildFilteredPools(courses, lockedSubjects, relaxed, bySubject).map((e) => e.filtered);
      if (hasJointSolution(pools)) {
        relaxHints.push({ type: "freeTime", value: ft, label: `Allow ${ft} slot` });
        for (const entry of poolEntries) {
          if (entry.basePool.some((sec) => (sec.slots || []).some((s) => doSlotsOverlap(s.time, ft)))) {
            addReason(entry.courseName, ft);
          }
        }
      }
    }
    for (const [courseName, staffList] of Object.entries(prefs.facultyBySubject || {})) {
      if (!staffList?.length) continue;
      const nextMap = { ...prefs.facultyBySubject };
      delete nextMap[courseName];
      const relaxed = { ...prefs, facultyBySubject: nextMap };
      const pools = buildFilteredPools(courses, lockedSubjects, relaxed, bySubject).map((e) => e.filtered);
      if (hasJointSolution(pools)) {
        const displayName =
          poolEntries.find((e) => e.courseName === courseName)?.displayName || courseName;
        relaxHints.push({
          type: "faculty",
          courseName,
          label: `Any faculty for ${displayName}`,
        });
        addReason(courseName, staffList.join(", "));
      }
    }

    // Fallback: if a course in a joint conflict still has no reason tag, list exact colliding slot(s)
    for (const pair of jointConflicts) {
      const [nameA, nameB] = pair.courseNames;
      const entryA = poolEntries.find((e) => e.courseName === nameA);
      const entryB = poolEntries.find((e) => e.courseName === nameB);
      if (!entryA || !entryB) continue;
      const needsA = bySubject[nameA]?.conflictReasons.length === 0;
      const needsB = bySubject[nameB]?.conflictReasons.length === 0;
      if (!needsA && !needsB) continue;
      for (const sA of entryA.filtered) {
        for (const sB of entryB.filtered) {
          for (const slA of sA.slots || []) {
            for (const slB of sB.slots || []) {
              if (slA.day === slB.day && doSlotsOverlap(slA.time, slB.time)) {
                const tag = `${slA.day.substring(0, 3)} ${slA.time}`;
                if (needsA) addReason(nameA, tag);
                if (needsB) addReason(nameB, `${slB.day.substring(0, 3)} ${slB.time}`);
              }
            }
          }
        }
      }
    }
  } else if (!hardPossible && hardPossibleBase && (lockedSubjects?.length || 0) > 1) {
    // Identify pairwise impossible subjects even ignoring preferences
    for (let i = 0; i < poolEntries.length; i++) {
      for (let j = i + 1; j < poolEntries.length; j++) {
        const a = poolEntries[i];
        const b = poolEntries[j];
        let hasValidPair = false;
        for (const sA of a.basePool) {
          for (const sB of b.basePool) {
            if (!sectionsOverlap(sA, sB)) {
              hasValidPair = true;
              break;
            }
          }
          if (hasValidPair) break;
        }
        if (!hasValidPair) {
          conflictingSubjects.add(a.displayName);
          conflictingSubjects.add(b.displayName);
        }
      }
    }
  }

  return {
    possible: hardPossible,
    exactPossible,
    hasAnyPrefs,
    conflictingSubjects: [...conflictingSubjects],
    jointConflicts,
    relaxHints,
    bySubject,
  };
}

export function generateTimetables(courses, lockedSubjects, rawPrefs = {}, opts = {}) {
  const { maxResults = 15, maxNodes = 50000 } = opts;
  const prefs = { ...DEFAULT_PREFERENCES, ...rawPrefs };
  const feasibility = checkFeasibility(courses, lockedSubjects, prefs);

  if (!lockedSubjects?.length || !feasibility.possible) {
    return {
      options: [],
      feasibility,
      truncated: false,
      exploredNodes: 0,
    };
  }

  const freeDaysSet = new Set(prefs.freeDays || []);
  const freeTimes = prefs.freeTimes || [];
  const facultyBySubject = prefs.facultyBySubject || {};

  // Build candidate section lists per locked subject
  const subjectEntries = lockedSubjects.map((item) => {
    const info = feasibility.bySubject[item.courseName];
    const allSections = (courses || []).filter((c) => c.courseName === item.courseName);
    const facultyPrefs = facultyBySubject[item.courseName] || [];
    const basePool = info?.pinnedSection ? [info.pinnedSection] : allSections;

    let candidates = basePool;
    if (prefs.strictMode) {
      candidates = basePool.filter((sec) =>
        sectionMatchesAllPrefs(sec, freeDaysSet, freeTimes, facultyPrefs)
      );
    }

    // Order candidates best-first so high-scoring exact matches appear immediately
    const scored = candidates
      .map((section) => ({
        section,
        localScore: scoreSectionLocal(section, facultyPrefs, freeDaysSet, freeTimes).score,
      }))
      .sort((a, b) => b.localScore - a.localScore || a.section.uniqueId.localeCompare(b.section.uniqueId))
      .map((x) => x.section);

    return {
      courseName: item.courseName,
      sections: scored,
    };
  });

  // Fail fast if any subject has 0 candidates (e.g. under strictMode)
  const emptySubjects = subjectEntries.filter((e) => e.sections.length === 0);
  if (emptySubjects.length > 0) {
    return {
      options: [],
      feasibility: {
        ...feasibility,
        possible: false,
        conflictingSubjects: emptySubjects.map((e) => e.courseName),
      },
      truncated: false,
      exploredNodes: 0,
    };
  }

  // MRV heuristic: schedule most constrained subjects first
  subjectEntries.sort((a, b) => a.sections.length - b.sections.length);

  const seenIds = new Set();
  const topResults = [];
  const current = [];
  let exploredNodes = 0;
  let truncated = false;

  const insertResult = (evaluated) => {
    if (seenIds.has(evaluated.id)) return;
    seenIds.add(evaluated.id);
    topResults.push(evaluated);
    topResults.sort((a, b) => {
      if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      if (a.metrics.totalGaps !== b.metrics.totalGaps) return a.metrics.totalGaps - b.metrics.totalGaps;
      return a.id.localeCompare(b.id);
    });
    if (topResults.length > maxResults) {
      topResults.pop();
    }
  };

  function backtrack(index) {
    if (exploredNodes >= maxNodes) {
      truncated = true;
      return;
    }

    if (index === subjectEntries.length) {
      insertResult(evaluateCombo([...current], prefs));
      return;
    }

    const { sections } = subjectEntries[index];
    for (let i = 0; i < sections.length; i++) {
      exploredNodes++;
      if (exploredNodes >= maxNodes) {
        truncated = true;
        return;
      }

      const candidate = sections[i];
      let hasCollision = false;
      for (let j = 0; j < current.length; j++) {
        if (sectionsOverlap(candidate, current[j])) {
          hasCollision = true;
          break;
        }
      }
      if (hasCollision) continue;

      current.push(candidate);
      backtrack(index + 1);
      current.pop();
    }
  }

  backtrack(0);

  return {
    options: topResults,
    feasibility: {
      ...feasibility,
      possible: topResults.length > 0,
    },
    truncated,
    exploredNodes,
  };
}

export default generateTimetables;
