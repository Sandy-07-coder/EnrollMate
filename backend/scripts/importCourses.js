import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Course from "../src/models/Course.js";
import { confirmPrompt, printListPreview } from "./confirmPrompt.js";

const filePath = process.argv[2] || path.resolve("../frontend/data/courses.data.json/CSE.json");
const dept = (process.argv[3] || path.basename(filePath, ".json")).toUpperCase();

function cleanCode(val) {
  if (val == null) return null;
  const s = String(val).trim().toUpperCase();
  if (!s || s === "NA" || s === "N/A" || s === "-") return null;
  return s;
}

function diffCourse(existing, next) {
  const changes = [];
  const fields = ["code_19", "code_24", "course_name", "short_name", "category", "credits"];
  for (const f of fields) {
    const a = existing[f] ?? null;
    const b = next[f] ?? null;
    if (a !== b) changes.push(`${f}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  }
  const prevPre = JSON.stringify((existing.prerequisites || []).slice().sort());
  const nextPre = JSON.stringify((next.prerequisites || []).slice().sort());
  if (prevPre !== nextPre) {
    changes.push(`prerequisites: ${prevPre} -> ${nextPre}`);
  }
  return changes;
}

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const records = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const prepared = [];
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

    prepared.push({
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
    });
  }

  await connectDB();

  const existingDocs = await Course.find({ dept }).lean();
  const existingMap = new Map(existingDocs.map((d) => [d.course_code, d]));

  const ops = [];
  const previewLines = [];
  let newCount = 0;
  let updateCount = 0;
  let unchangedCount = 0;

  for (const item of prepared) {
    const existing = existingMap.get(item.course_code);
    if (!existing) {
      newCount++;
      previewLines.push(`NEW    ${item.course_code} (${item.course_name}) [${item.category}, ${item.credits}cr]`);
      ops.push({
        updateOne: {
          filter: { dept, course_code: item.course_code },
          update: { $set: item },
          upsert: true,
        },
      });
    } else {
      const changes = diffCourse(existing, item);
      if (changes.length > 0) {
        updateCount++;
        previewLines.push(`UPDATE ${item.course_code} (${item.course_name}): ${changes.join(", ")}`);
        ops.push({
          updateOne: {
            filter: { dept, course_code: item.course_code },
            update: { $set: item },
            upsert: true,
          },
        });
      } else {
        unchangedCount++;
      }
    }
  }

  console.log(`\nCourses import preview — ${dept} (${filePath})`);
  console.log(`  Total in file: ${prepared.length}`);
  console.log(`  New:           ${newCount}`);
  console.log(`  Updates:       ${updateCount}`);
  console.log(`  Unchanged:     ${unchangedCount}`);

  if (ops.length === 0) {
    console.log("\nEverything is already up to date.");
    process.exit(0);
  }

  console.log("\nChanges:");
  printListPreview(previewLines, 25);

  const ok = await confirmPrompt(`Type "yes" to apply ${ops.length} course change(s): `);
  if (!ok) {
    console.log("Aborted. No changes were written to MongoDB.");
    process.exit(0);
  }

  const result = await Course.bulkWrite(ops);
  console.log("Import complete:", {
    inserted: result.upsertedCount,
    updated: result.modifiedCount,
  });
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
