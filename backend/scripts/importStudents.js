import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Student from "../src/models/Student.js";
import { confirmPrompt, normalizeSemObject, printListPreview } from "./confirmPrompt.js";

const filePath = process.argv[2] || path.resolve("../frontend/data/students.data.json/2026-Students.json");
const defaultBatch = Number(process.argv[3] || 2026);
const defaultRegulation = process.argv[4] || "r24";

function cleanRegNo(val) {
  return String(val || "").trim().toUpperCase();
}

function diffStudent(existing, next) {
  const changes = [];
  const fields = ["student_name", "college_email", "dept", "batch", "batch_group", "regulation", "entry_type"];
  for (const f of fields) {
    const a = existing[f] ?? null;
    const b = next[f] ?? null;
    if (a !== b) changes.push(f);
  }
  const prevComp = normalizeSemObject(existing.completed_courses);
  const nextComp = normalizeSemObject(next.completed_courses);
  const allSems = new Set([...Object.keys(prevComp), ...Object.keys(nextComp)]);
  const changedSems = [];
  for (const sem of [...allSems].sort()) {
    const p = JSON.stringify(prevComp[sem] || []);
    const n = JSON.stringify(nextComp[sem] || []);
    if (p !== n) {
      changedSems.push(`${sem}(${(prevComp[sem] || []).length}->${(nextComp[sem] || []).length})`);
    }
  }
  if (changedSems.length > 0) {
    changes.push(`completed_courses[${changedSems.join(",")}]`);
  }
  return changes;
}

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Student file not found: ${filePath}`);
  }

  const records = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const prepared = [];
  let skipped = 0;

  for (const raw of records) {
    const regNo = cleanRegNo(raw.register_number ?? raw.registerNumber);
    const name = String(raw.student_name ?? raw.studentName ?? "").trim();
    const dept = String(raw.dept || "").trim().toUpperCase();
    if (!regNo || !name || !dept) {
      skipped++;
      continue;
    }

    const entryType =
      raw.entry_type === "lateral" || raw.lateral_entry === true ? "lateral" : "regular";

    // admission_year stores the 4-digit year (e.g. 2026).
    // batch (1 or 2) stores the SBC / FC track group.
    const rawYear = Number(raw.admission_year ?? raw.admissionYear);
    const rawBatch = Number(raw.batch);
    const admissionYear =
      Number.isInteger(rawYear) && rawYear >= 2000 && rawYear <= 2100
        ? rawYear
        : Number.isInteger(rawBatch) && rawBatch >= 2000 && rawBatch <= 2100
        ? rawBatch
        : defaultBatch;
    const batchGroup =
      rawBatch === 1 || rawBatch === 2
        ? rawBatch
        : raw.batch_group === 1 || raw.batch_group === 2
        ? raw.batch_group
        : null;

    prepared.push({
      register_number: regNo,
      student_name: name,
      college_email: raw.college_email ? String(raw.college_email).trim().toLowerCase() : null,
      dept,
      batch: admissionYear,
      batch_group: batchGroup,
      regulation: raw.regulation === "r19" ? "r19" : defaultRegulation,
      entry_type: entryType,
      completed_courses: normalizeSemObject(raw.completed_courses),
      source: "excel_import",
    });
  }

  await connectDB();

  // Fetch existing docs in chunks so we can show an accurate diff
  const existingMap = new Map();
  const regNos = prepared.map((p) => p.register_number);
  const fetchChunk = 500;
  for (let i = 0; i < regNos.length; i += fetchChunk) {
    const docs = await Student.find(
      { register_number: { $in: regNos.slice(i, i + fetchChunk) } },
      "register_number student_name college_email dept batch batch_group regulation entry_type completed_courses"
    ).lean();
    for (const d of docs) existingMap.set(d.register_number, d);
  }

  const ops = [];
  const previewLines = [];
  const fieldCounts = {};
  let newCount = 0;
  let updateCount = 0;
  let unchangedCount = 0;

  for (const item of prepared) {
    const existing = existingMap.get(item.register_number);
    if (!existing) {
      newCount++;
      previewLines.push(`NEW    ${item.register_number} [${item.dept}, ${item.batch}, ${item.entry_type}]`);
      ops.push({
        updateOne: {
          filter: { register_number: item.register_number },
          update: { $set: { ...item, imported_at: new Date() } },
          upsert: true,
        },
      });
    } else {
      const changes = diffStudent(existing, item);
      if (changes.length > 0) {
        updateCount++;
        for (const ch of changes) {
          const key = ch.startsWith("completed_courses") ? "completed_courses" : ch;
          fieldCounts[key] = (fieldCounts[key] || 0) + 1;
        }
        previewLines.push(`UPDATE ${item.register_number}: ${changes.join(", ")}`);
        ops.push({
          updateOne: {
            filter: { register_number: item.register_number },
            update: { $set: { ...item, imported_at: new Date() } },
            upsert: true,
          },
        });
      } else {
        unchangedCount++;
      }
    }
  }

  console.log(`\nStudents import preview (${filePath})`);
  console.log(`  Valid in file: ${prepared.length} (skipped ${skipped})`);
  console.log(`  New:           ${newCount}`);
  console.log(`  Updates:       ${updateCount}`);
  console.log(`  Unchanged:     ${unchangedCount}`);
  if (Object.keys(fieldCounts).length > 0) {
    console.log("  Fields changing:", fieldCounts);
  }

  if (ops.length === 0) {
    console.log("\nEverything is already up to date.");
    process.exit(0);
  }

  console.log("\nSample changes:");
  printListPreview(previewLines, 15);

  const ok = await confirmPrompt(`Type "yes" to apply ${ops.length} student change(s): `);
  if (!ok) {
    console.log("Aborted. No changes were written to MongoDB.");
    process.exit(0);
  }

  const chunkSize = 500;
  let upserted = 0;
  let modified = 0;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const res = await Student.bulkWrite(ops.slice(i, i + chunkSize));
    upserted += res.upsertedCount;
    modified += res.modifiedCount;
  }

  console.log("Import complete:", { inserted: upserted, updated: modified });
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
