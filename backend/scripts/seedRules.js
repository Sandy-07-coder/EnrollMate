import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import CurriculumRule from "../src/models/CurriculumRule.js";
import { confirmPrompt, printListPreview } from "./confirmPrompt.js";

const filePath = process.argv[2] || path.resolve("./data/curriculum_rules/all-departments.json");

function diffRule(existing, next) {
  const changes = [];
  if (existing.total_required_credits !== next.total_required_credits) {
    changes.push(`total: ${existing.total_required_credits} -> ${next.total_required_credits}`);
  }
  const prevCats = new Map((existing.categories || []).map((c) => [c.code, c]));
  const nextCats = new Map((next.categories || []).map((c) => [c.code, c]));
  const allCodes = new Set([...prevCats.keys(), ...nextCats.keys()]);
  for (const code of allCodes) {
    const p = prevCats.get(code)?.required_credits;
    const n = nextCats.get(code)?.required_credits;
    if (p !== n) changes.push(`${code}: ${p ?? "none"} -> ${n ?? "none"}`);
  }
  return changes;
}

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Curriculum rules file not found: ${filePath}`);
  }

  const rules = JSON.parse(fs.readFileSync(filePath, "utf8"));
  await connectDB();

  const toWrite = [];
  const previewLines = [];
  let newCount = 0;
  let updateCount = 0;
  let unchangedCount = 0;

  for (const rule of rules) {
    const filter = {
      dept: rule.dept,
      regulation: rule.regulation,
      entry_type: rule.entry_type,
      batch_from: rule.batch_from,
    };
    const existing = await CurriculumRule.findOne(filter).lean();
    const label = `${rule.dept} ${rule.regulation} ${rule.entry_type} (from ${rule.batch_from})`;

    if (!existing) {
      newCount++;
      previewLines.push(`NEW    ${label}: total ${rule.total_required_credits} cr`);
      toWrite.push({ filter, rule });
    } else {
      const changes = diffRule(existing, rule);
      if (changes.length > 0) {
        updateCount++;
        previewLines.push(`UPDATE ${label}: ${changes.join(", ")}`);
        toWrite.push({ filter, rule });
      } else {
        unchangedCount++;
      }
    }
  }

  console.log(`\nCurriculum rules preview (${filePath})`);
  console.log(`  New:       ${newCount}`);
  console.log(`  Updates:   ${updateCount}`);
  console.log(`  Unchanged: ${unchangedCount}`);

  if (toWrite.length === 0) {
    console.log("\nEverything is already up to date.");
    process.exit(0);
  }

  console.log("\nChanges:");
  printListPreview(previewLines, 20);

  const ok = await confirmPrompt(`Type "yes" to apply ${toWrite.length} rule change(s): `);
  if (!ok) {
    console.log("Aborted. No changes were written to MongoDB.");
    process.exit(0);
  }

  for (const { filter, rule } of toWrite) {
    await CurriculumRule.updateOne(filter, { $set: rule }, { upsert: true });
  }

  console.log(`Applied ${toWrite.length} curriculum rule change(s).`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
