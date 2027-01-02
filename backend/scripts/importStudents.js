import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Student from "../src/models/Student.js";

const filePath = process.argv[2] || path.resolve("../frontend/data/students.data.json/2026-Students.json");
const defaultBatch = Number(process.argv[3] || 2026);
const defaultRegulation = process.argv[4] || "r24";

function cleanRegNo(val) {
  return String(val || "").trim().toUpperCase();
}

function normalizeCompleted(rawCompleted) {
  if (!rawCompleted || typeof rawCompleted !== "object") return {};
  const out = {};
  for (const [sem, codes] of Object.entries(rawCompleted)) {
    if (!Array.isArray(codes)) continue;
    out[sem.trim()] = [
      ...new Set(codes.map((c) => String(c || "").trim().toUpperCase()).filter(Boolean)),
    ];
  }
  return out;
}

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Student file not found: ${filePath}`);
  }
  await connectDB();

  const records = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const ops = [];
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

    ops.push({
      updateOne: {
        filter: { register_number: regNo },
        update: {
          $set: {
            register_number: regNo,
            student_name: name,
            college_email: raw.college_email ? String(raw.college_email).trim().toLowerCase() : null,
            dept,
            batch: Number(raw.batch) || defaultBatch,
            regulation: raw.regulation === "r19" ? "r19" : defaultRegulation,
            entry_type: entryType,
            completed_courses: normalizeCompleted(raw.completed_courses),
            source: "excel_import",
            imported_at: new Date(),
          },
        },
        upsert: true,
      },
    });
  }

  const chunkSize = 500;
  let upserted = 0;
  let modified = 0;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const res = await Student.bulkWrite(ops.slice(i, i + chunkSize));
    upserted += res.upsertedCount;
    modified += res.modifiedCount;
  }

  console.log(`Processed ${ops.length} students (skipped ${skipped})`, { upserted, modified });
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
