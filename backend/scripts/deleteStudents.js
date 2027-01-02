import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import Student from "../src/models/Student.js";

// Usage:
//   node scripts/deleteStudents.js --all                  (dry run: shows count)
//   node scripts/deleteStudents.js --all --confirm        (deletes ALL students)
//   node scripts/deleteStudents.js --batch=1 --confirm    (deletes students where batch === 1)
//   node scripts/deleteStudents.js --bad-batch --confirm  (deletes students where batch < 2000)

const args = process.argv.slice(2);
const isConfirm = args.includes("--confirm");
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
    throw new Error(
      "Specify a filter: --bad-batch, --batch=<num>, --dept=<CODE>, or --all (add --confirm to actually delete)"
    );
  }
  return filter;
}

async function run() {
  const filter = buildFilter();
  await connectDB();

  const count = await Student.countDocuments(filter);
  console.log("Filter:", JSON.stringify(filter), "| Matching students:", count);

  if (count === 0) {
    console.log("Nothing to delete.");
    process.exit(0);
  }

  if (!isConfirm) {
    console.log("DRY RUN — re-run with --confirm to delete these records.");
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
