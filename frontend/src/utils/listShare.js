const ALLOWED_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ALLOWED_TIMES = ["8-10", "10-12", "1-3", "3-5"];
const MAX_PAYLOAD_BYTES = 50 * 1024;
const MAX_COURSES = 15;
const MAX_NAME_LEN = 60;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeString(val, maxLen = 120) {
  if (typeof val !== "string") return "";
  return val.trim().replace(/\s+/g, " ").slice(0, maxLen);
}

function sanitizeCode(val) {
  if (val == null) return null;
  const s = sanitizeString(String(val), 32).toUpperCase();
  return s.length > 0 ? s : null;
}

function sanitizeCourse(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const displayName = sanitizeString(raw.displayName, 120);
  if (!displayName) return null;
  const code19 = sanitizeCode(raw.code_19 ?? raw.code_2019);
  const code24 = sanitizeCode(raw.code_24 ?? raw.code_2024);
  const courseCode =
    sanitizeCode(raw.courseCode) ||
    code24 ||
    code19 ||
    displayName.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 24);
  const creditsNum = Number(raw.credits);
  const credits = Number.isFinite(creditsNum) && creditsNum >= 0 && creditsNum <= 20 ? creditsNum : 0;
  const category = raw.category ? sanitizeString(String(raw.category), 40).toUpperCase() : null;

  return {
    courseCode,
    code_19: code19,
    code_24: code24,
    displayName,
    credits,
    category,
  };
}

function sanitizePreferences(rawPrefs) {
  const safe = {
    freeDays: [],
    freeTimes: [],
    facultyByCourse: {},
    strictMode: false,
  };

  if (!rawPrefs || typeof rawPrefs !== "object" || Array.isArray(rawPrefs)) {
    return safe;
  }

  if (Array.isArray(rawPrefs.freeDays)) {
    safe.freeDays = [...new Set(rawPrefs.freeDays.filter((d) => ALLOWED_DAYS.includes(d)))];
  }
  if (Array.isArray(rawPrefs.freeTimes)) {
    safe.freeTimes = [...new Set(rawPrefs.freeTimes.filter((t) => ALLOWED_TIMES.includes(t)))];
  }
  safe.strictMode = Boolean(rawPrefs.strictMode);

  if (rawPrefs.facultyByCourse && typeof rawPrefs.facultyByCourse === "object" && !Array.isArray(rawPrefs.facultyByCourse)) {
    for (const [key, list] of Object.entries(rawPrefs.facultyByCourse)) {
      if (UNSAFE_KEYS.has(key)) continue;
      const cleanKey = sanitizeCode(key);
      if (!cleanKey || !Array.isArray(list)) continue;
      const cleanList = [
        ...new Set(
          list
            .filter((item) => typeof item === "string")
            .map((item) => sanitizeString(item, 80))
            .filter(Boolean)
        ),
      ].slice(0, 10);
      if (cleanList.length > 0) {
        safe.facultyByCourse[cleanKey] = cleanList;
      }
    }
  }

  return safe;
}

export function serializeList(list) {
  const courses = (list?.courses || []).map(sanitizeCourse).filter(Boolean).slice(0, MAX_COURSES);
  const preferences = sanitizePreferences(list?.preferences);
  const payload = {
    app: "EnrollMate",
    version: 1,
    list: {
      name: sanitizeString(list?.name || "My List", MAX_NAME_LEN) || "My List",
      courses,
      preferences,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedList(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { ok: false, error: "Paste list JSON first" };
  }
  if (rawText.length > MAX_PAYLOAD_BYTES) {
    return { ok: false, error: "JSON exceeds 50 KB limit" };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText, (key, value) => (UNSAFE_KEYS.has(key) ? undefined : value));
  } catch {
    return { ok: false, error: "Invalid JSON format" };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Expected a JSON object" };
  }

  if (parsed.version !== 1 || !parsed.list || typeof parsed.list !== "object") {
    return { ok: false, error: "Unsupported list format (expected version 1)" };
  }

  const name = sanitizeString(parsed.list.name, MAX_NAME_LEN);
  if (!name) {
    return { ok: false, error: "List name is missing" };
  }

  if (!Array.isArray(parsed.list.courses) || parsed.list.courses.length === 0) {
    return { ok: false, error: "List must include at least 1 course" };
  }

  if (parsed.list.courses.length > MAX_COURSES) {
    return { ok: false, error: `Max ${MAX_COURSES} courses per list` };
  }

  const courses = parsed.list.courses.map(sanitizeCourse).filter(Boolean);
  if (courses.length === 0) {
    return { ok: false, error: "No valid courses found in JSON" };
  }

  return {
    ok: true,
    data: {
      name,
      courses,
      preferences: sanitizePreferences(parsed.list.preferences),
    },
  };
}

async function copyTextSafe(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  if (typeof document !== "undefined") {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "absolute";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  }
  return false;
}

export async function copyListJSON(list) {
  const json = serializeList(list);
  const ok = await copyTextSafe(json);
  return { ok, json };
}

export async function shareOrCopyList(list) {
  const json = serializeList(list);
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: `EnrollMate — ${list?.name || "Semester Plan"}`,
        text: json,
      });
      return { method: "share", ok: true };
    } catch (err) {
      if (err?.name === "AbortError") {
        return { method: "cancelled", ok: false };
      }
      // Fall through to clipboard copy if share fails
    }
  }
  const ok = await copyTextSafe(json);
  return { method: "copy", ok };
}
