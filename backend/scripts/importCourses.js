import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Course from "../src/models/Course.js";

const filePath = process.argv[2] || path.resolve("../frontend/data/courses.data.json/CSE.json");
const dept = (process.argv[3] || path.basename(filePath, ".json")).toUpperCase();

function cleanCode(val) {
  if (val == null) return null;
  const s = String(val).trim().toUpperCase();
  return s.length > 0 ? s : null;
}

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  await connectDB();

  const records = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const ops = [];
  const seen = new Set();

  for (const raw of records) {
    const code19 = cleanCode(raw.code_19 ?? raw.code_2019);
    const code24 = cleanCode(raw.code_24 ?? raw.code_2024);
    const courseName = String(raw.courseName ?? raw.course_name ?? "").trim();
    if (!courseName) continue;

    const courseCode =
      code24 ||
      code19 ||
      courseName.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 24);
    if (seen.has(courseCode)) continue;
    seen.add(courseCode);

    ops.push({
      updateOne: {
        filter: { dept, course_code: courseCode },
        update: {
          $set: {
            dept,
            course_code: courseCode,
            code_19: code19,
            code_24: code24,
            course_name: courseName,
            short_name: String(raw.shortName ?? raw.short_name ?? "").trim(),
            category: String(raw.category || "OTHER").trim().toUpperCase(),
            credits: Number.isFinite(Number(raw.credits)) ? Number(raw.credits) : 0,
            prerequisites: Array.isArray(raw.prerequisites)
              ? raw.prerequisites.map(cleanCode).filter(Boolean)
              : [],
            is_active: true,
          },
        },
        upsert: true,
      },
    });
  }

  const result = await Course.bulkWrite(ops);
  console.log(`Imported ${ops.length} courses for ${dept}`, {
    upserted: result.upsertedCount,
    modified: result.modifiedCount,
  });
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
