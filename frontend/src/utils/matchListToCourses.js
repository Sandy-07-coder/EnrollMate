function normText(str) {
  return String(str ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normCode(str) {
  const s = String(str ?? "").trim().toUpperCase();
  return s.length > 0 ? s : null;
}

function extractCamuCode(course) {
  if (course?.courseCode) return normCode(course.courseCode);
  const parts = String(course?.uniqueId || "").split("_");
  return parts.length >= 2 ? normCode(parts[1]) : null;
}

export function matchListToCourses(list, camuCourses = []) {
  const matched = [];
  const missingCourses = [];
  const missingFaculty = [];

  if (!list?.courses?.length) {
    return { matched, missingCourses, missingFaculty, hasIssues: false };
  }

  // Group CAMU courses by courseName for fast lookup
  const subjectMap = new Map();
  for (const c of camuCourses) {
    if (!subjectMap.has(c.courseName)) {
      subjectMap.set(c.courseName, {
        courseName: c.courseName,
        courseCode: extractCamuCode(c),
        displayName: c.displayName || c.courseName,
        normDisplayName: normText(c.displayName || c.courseName),
        normCourseName: normText(c.courseName),
        faculty: new Set(),
      });
    }
    if (c.staff) subjectMap.get(c.courseName).faculty.add(c.staff);
  }

  const subjects = Array.from(subjectMap.values());
  const facultyByCourse = list.preferences?.facultyByCourse || {};

  for (const item of list.courses) {
    const code24 = normCode(item.code_24);
    const code19 = normCode(item.code_19);
    const fallbackCode = normCode(item.courseCode);
    const targetName = normText(item.displayName);

    let found = null;
    let matchedVia = null;

    if (code24) {
      found = subjects.find((s) => s.courseCode === code24);
      if (found) matchedVia = "code_24";
    }
    if (!found && code19) {
      found = subjects.find((s) => s.courseCode === code19);
      if (found) matchedVia = "code_19";
    }
    if (!found && fallbackCode) {
      found = subjects.find((s) => s.courseCode === fallbackCode);
      if (found) matchedVia = "courseCode";
    }
    if (!found && targetName) {
      found = subjects.find(
        (s) => s.normDisplayName === targetName || s.normCourseName.includes(targetName)
      );
      if (found) matchedVia = "name";
    }

    if (!found) {
      missingCourses.push(item);
      continue;
    }

    const availableFaculty = Array.from(found.faculty).sort();
    const wantedFaculty =
      facultyByCourse[item.courseCode] ||
      (code24 && facultyByCourse[code24]) ||
      (code19 && facultyByCourse[code19]) ||
      [];

    const facultyMatches = [];
    for (const wanted of wantedFaculty) {
      const q = normText(wanted);
      if (!q) continue;
      // Exact case-insensitive first, then substring fuzzy match
      const exact = availableFaculty.filter((f) => normText(f) === q);
      const hits =
        exact.length > 0
          ? exact
          : availableFaculty.filter((f) => normText(f).includes(q));

      if (hits.length > 0) {
        facultyMatches.push({ wanted, resolved: hits[0], allMatches: hits });
      } else {
        facultyMatches.push({ wanted, resolved: null, allMatches: [] });
        missingFaculty.push({
          listCourse: item,
          matchedCourseName: found.courseName,
          wanted,
          available: availableFaculty,
        });
      }
    }

    matched.push({
      listCourse: item,
      matchedCourseName: found.courseName,
      matchedVia,
      facultyMatches,
    });
  }

  return {
    matched,
    missingCourses,
    missingFaculty,
    hasIssues: missingCourses.length > 0 || missingFaculty.length > 0,
  };
}

export default matchListToCourses;
