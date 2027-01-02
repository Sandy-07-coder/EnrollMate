export function maskEmail(email) {
  if (!email || typeof email !== "string" || !email.includes("@")) return "***";
  const [local, domain] = email.split("@");
  const head = local.slice(0, 1);
  return `${head}***@${domain}`;
}

export function maskName(name) {
  if (!name || typeof name !== "string") return "";
  return name
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 2) return part;
      return `${part.slice(0, 2)}${"*".repeat(Math.min(4, part.length - 2))}`;
    })
    .join(" ");
}

export function computeAcademicYear(batch, entryType = "regular") {
  const num = Number(batch);
  if (!Number.isFinite(num)) return null;
  const now = new Date();
  // Academic year rolls over around July
  const academicStartYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const rawYear = academicStartYear - num + 1 + (entryType === "lateral" ? 1 : 0);
  const clamped = Math.max(1, Math.min(4, rawYear));
  const labels = { 1: "I", 2: "II", 3: "III", 4: "IV" };
  return labels[clamped];
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    email: user.email,
    role: user.role || "student",
    register_number: user.register_number || null,
    entry_type: user.entry_type || null,
    verification_status: user.verification_status || "unmapped",
    confirmed_at: user.confirmed_at || null,
    confirmed_semesters: Array.isArray(user.confirmed_semesters) ? user.confirmed_semesters : [],
    credits_confirmed_at: user.credits_confirmed_at || null,
    manual_profile: user.manual_profile
      ? {
          dept: user.manual_profile.dept || null,
          batch: user.manual_profile.batch || null,
          regulation: user.manual_profile.regulation || "r24",
        }
      : null,
  };
}
