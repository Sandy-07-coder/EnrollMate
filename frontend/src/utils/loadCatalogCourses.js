function cleanCode(val) {
  if (val == null) return null;
  const str = String(val).trim().toUpperCase();
  if (!str || str === "NA" || str === "N/A" || str === "-") return null;
  return str;
}

export function normalizeCatalogRecords(records) {
  if (!Array.isArray(records)) return [];

  const seen = new Set();
  const normalized = [];

  for (const raw of records) {
    if (!raw || typeof raw !== "object") continue;

    const code19 = cleanCode(raw.code_19 ?? raw.code_2019);
    const code24 = cleanCode(raw.code_24 ?? raw.code_2024);
    const displayName = String(raw.courseName ?? raw.course_name ?? raw.displayName ?? "").trim();
    if (!displayName) continue;

    const courseCode =
      code24 ||
      code19 ||
      cleanCode(raw.courseCode) ||
      displayName.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 24);
    const dedupeKey = `${courseCode}|${displayName.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const credits = Number.isFinite(Number(raw.credits)) ? Number(raw.credits) : 0;
    const category = raw.category ? String(raw.category).trim().toUpperCase() : null;

    normalized.push({
      courseCode,
      code_19: code19,
      code_24: code24,
      displayName,
      credits,
      category,
    });
  }

  return normalized.sort((a, b) => a.displayName.localeCompare(b.displayName));
}
