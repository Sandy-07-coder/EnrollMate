import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Student from "../src/models/Student.js";
import { confirmPrompt } from "./confirmPrompt.js";

// Usage:
//   node scripts/deleteStudents.js --bad-batch     (prompts for "yes" before deleting batch < 2000)
//   node scripts/deleteStudents.js --batch=2026    (prompts for "yes" before deleting batch 2026)
//   node scripts/deleteStudents.js --dept=CSE      (prompts for "yes" before deleting dept CSE)
//   node scripts/deleteStudents.js --all           (prompts for "yes" before deleting ALL students)

const args = process.argv.slice(2);
const isAll = args.includes("--all");
const isBadBatch = args.includes("--bad-batch");
const batchArg = args.find((a) => a.startsWith("--batch="));
const deptArg = args.find((a) => a.startsWith("--dept="));

function buildFilter() {
  const filter = {};
  if (isBadBatch) {
    filter.batch = { $lt: 2000 };
  } else if (batchArg) {
    const val = Number(batchArg.split("=")[1]);
    if (!Number.isFinite(val)) {
      throw new Error(`Invalid --batch value: ${batchArg}`);
    }
    filter.batch = val;
  }
  if (deptArg) {
    filter.dept = deptArg.split("=")[1].trim().toUpperCase();
  }
  if (!isAll && Object.keys(filter).length === 0) {
    throw new Error("Specify a filter: --bad-batch, --batch=<num>, --dept=<CODE>, or --all");
  }
  return filter;
}

async function run() {
  const filter = buildFilter();
  await connectDB();

  const count = await Student.countDocuments(filter);
  console.log("\nDelete students preview");
  console.log("  Filter:           ", JSON.stringify(filter));
  console.log("  Matching students:", count);

  if (count === 0) {
    console.log("\nNothing to delete.");
    process.exit(0);
  }

  const ok = await confirmPrompt(`Type "yes" to permanently delete ${count} student(s): `);
  if (!ok) {
    console.log("Aborted. No records were deleted.");
    process.exit(0);
  }

  const res = await Student.deleteMany(filter);
  console.log(`Deleted ${res.deletedCount} student record(s).`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
