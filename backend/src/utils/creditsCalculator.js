function toPlainMap(maybeMap) {
  if (!maybeMap) return {};
  if (maybeMap instanceof Map) {
    return Object.fromEntries(maybeMap.entries());
  }
  if (typeof maybeMap.toObject === "function") {
    return maybeMap.toObject();
  }
  return { ...maybeMap };
}

function normCode(code) {
  const s = String(code || "").trim().toUpperCase();
  return s.length > 0 ? s : null;
}

function semSortKey(semKey) {
  const m = String(semKey).match(/\d+/);
  return m ? parseInt(m[0], 10) : 999;
}

export function buildCourseLookup(courses = []) {
  const byCode = new Map();
  for (const c of courses) {
    const code = normCode(c.course_code);
    const c19 = normCode(c.code_19);
    const c24 = normCode(c.code_24);
    if (c24) byCode.set(c24, c);
    if (c19 && !byCode.has(c19)) byCode.set(c19, c);
    if (code && !byCode.has(code)) byCode.set(code, c);
  }
  return byCode;
}

export function calculateCreditsSummary({
  officialCompleted = {},
  overrides = { added: [], removed: [] },
  confirmedSemesters = [],
  courses = [],
  rule = null,
}) {
  const lookup = buildCourseLookup(courses);
  const removedSet = new Set((overrides?.removed || []).map(normCode).filter(Boolean));
  const confirmedSet = new Set((confirmedSemesters || []).map((s) => String(s).trim().toLowerCase()));
  const rawSemMap = toPlainMap(officialCompleted);

  // Merge official + student added overrides into semester buckets
  const mergedBySem = new Map();
  for (const [sem, codes] of Object.entries(rawSemMap)) {
    const list = Array.isArray(codes) ? codes : [];
    if (!mergedBySem.has(sem)) mergedBySem.set(sem, []);
    mergedBySem.get(sem).push(...list.map(normCode).filter(Boolean));
  }
  for (const item of overrides?.added || []) {
    const sem = String(item.sem || "sem1").trim();
    const code = normCode(item.course_code);
    if (!code) continue;
    if (!mergedBySem.has(sem)) mergedBySem.set(sem, []);
    mergedBySem.get(sem).push(code);
  }

  // Deduplicate canonically across semesters & respect removed overrides
  const seenCanonical = new Set();
  const completedRecords = [];
  const unknownCodes = [];
  const semesters = [];
  const sortedSemKeys = [...mergedBySem.keys()].sort((a, b) => semSortKey(a) - semSortKey(b));

  for (const sem of sortedSemKeys) {
    const semCourses = [];
    let semCredits = 0;

    for (const rawCode of mergedBySem.get(sem)) {
      if (removedSet.has(rawCode)) continue;
      const matched = lookup.get(rawCode);
      const canonical = matched ? normCode(matched.course_code) : rawCode;

      if (removedSet.has(canonical)) continue;
      if (matched) {
        const c19 = normCode(matched.code_19);
        const c24 = normCode(matched.code_24);
        if ((c19 && removedSet.has(c19)) || (c24 && removedSet.has(c24))) continue;
      }
      if (seenCanonical.has(canonical)) continue;
      seenCanonical.add(canonical);

      if (matched) {
        const rec = {
          course_code: matched.course_code,
          code_19: matched.code_19 || null,
          code_24: matched.code_24 || null,
          course_name: matched.course_name,
          short_name: matched.short_name || "",
          category: matched.category,
          credits: matched.credits || 0,
          sem,
        };
        completedRecords.push(rec);
        semCourses.push(rec);
        semCredits += rec.credits;
      } else {
        unknownCodes.push({ code: rawCode, sem });
      }
    }

    semesters.push({
      sem,
      credits: semCredits,
      count: semCourses.length,
      confirmed: confirmedSet.has(sem.toLowerCase()),
      courses: semCourses,
    });
  }

  // Category aggregation
  const categoryMap = new Map();
  if (rule?.categories?.length) {
    for (const cat of rule.categories) {
      categoryMap.set(cat.code.toUpperCase(), {
        code: cat.code.toUpperCase(),
        label: cat.label,
        completed: 0,
        required: cat.required_credits || 0,
        remaining: cat.required_credits || 0,
        done: false,
        courses: [],
      });
    }
  }

  let totalCompleted = 0;
  for (const rec of completedRecords) {
    totalCompleted += rec.credits;
    const catKey = (rec.category || "OTHER").toUpperCase();
    if (!categoryMap.has(catKey)) {
      categoryMap.set(catKey, {
        code: catKey,
        label: catKey,
        completed: 0,
        required: 0,
        remaining: 0,
        done: true,
        courses: [],
      });
    }
    const bucket = categoryMap.get(catKey);
    bucket.completed += rec.credits;
    bucket.courses.push(rec);
  }

  const categories = [...categoryMap.values()].map((b) => {
    const remaining = Math.max(0, b.required - b.completed);
    return {
      ...b,
      remaining,
      done: b.required > 0 ? b.completed >= b.required : true,
    };
  });

  const totalRequired =
    rule?.total_required_credits ??
    categories.reduce((sum, c) => sum + c.required, 0);
  const categoriesDone = categories.filter((c) => c.required > 0 && c.done).length;
  const totalRuleCategories = categories.filter((c) => c.required > 0).length;

  const pendingSemesters = semesters
    .filter((s) => !s.confirmed && s.courses.length > 0)
    .map((s) => s.sem);

  return {
    total_completed_credits: totalCompleted,
    total_required_credits: totalRequired,
    remaining_credits: Math.max(0, totalRequired - totalCompleted),
    completion_percent:
      totalRequired > 0 ? Math.min(100, Math.round((totalCompleted / totalRequired) * 1000) / 10) : 0,
    categories_done: categoriesDone,
    total_categories: totalRuleCategories,
    categories,
    semesters,
    confirmed_semesters: [...confirmedSet],
    pending_semesters: pendingSemesters,
    completed_codes: [...seenCanonical],
    unknown_codes: unknownCodes,
  };
}
