import fs from "node:fs";
import path from "node:path";
import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import CurriculumRule from "../src/models/CurriculumRule.js";

const filePath = process.argv[2] || path.resolve("./data/curriculum_rules/CSE.json");

async function run() {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Curriculum rules file not found: ${filePath}`);
  }

  const rules = JSON.parse(fs.readFileSync(filePath, "utf8"));
  await connectDB();

  for (const rule of rules) {
    await CurriculumRule.updateOne(
      {
        dept: rule.dept,
        regulation: rule.regulation,
        entry_type: rule.entry_type,
        batch_from: rule.batch_from,
      },
      { $set: rule },
      { upsert: true }
    );
  }

  console.log(`Seeded ${rules.length} curriculum rule set(s) from ${filePath}`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
