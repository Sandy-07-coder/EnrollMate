import "dotenv/config";
import { connectDB } from "../src/config/db.js";
import CurriculumRule from "../src/models/CurriculumRule.js";

// TODO: Replace placeholder credit thresholds with official college regular & lateral values.
// Category codes match frontend/data/courses.data.json/CSE.json: HS, BS, ES, PC, PE, OE, EEC, MC.
const SEED_RULES = [
  {
    dept: "CSE",
    regulation: "r24",
    batch_from: 2024,
    entry_type: "regular",
    total_required_credits: 160,
    categories: [
      { code: "HS", label: "Humanities & Social Sciences", required_credits: 12 },
      { code: "BS", label: "Basic Sciences", required_credits: 24 },
      { code: "ES", label: "Engineering Sciences", required_credits: 24 },
      { code: "PC", label: "Professional Core", required_credits: 54 },
      { code: "PE", label: "Professional Electives", required_credits: 18 },
      { code: "OE", label: "Open Electives", required_credits: 12 },
      { code: "EEC", label: "Employability Enhancement", required_credits: 16 },
      { code: "MC", label: "Mandatory Courses", required_credits: 0 },
    ],
  },
  {
    dept: "CSE",
    regulation: "r24",
    batch_from: 2024,
    entry_type: "lateral",
    total_required_credits: 120,
    categories: [
      { code: "HS", label: "Humanities & Social Sciences", required_credits: 8 },
      { code: "BS", label: "Basic Sciences", required_credits: 12 },
      { code: "ES", label: "Engineering Sciences", required_credits: 12 },
      { code: "PC", label: "Professional Core", required_credits: 44 },
      { code: "PE", label: "Professional Electives", required_credits: 18 },
      { code: "OE", label: "Open Electives", required_credits: 12 },
      { code: "EEC", label: "Employability Enhancement", required_credits: 14 },
      { code: "MC", label: "Mandatory Courses", required_credits: 0 },
    ],
  },
];

async function run() {
  await connectDB();
  for (const rule of SEED_RULES) {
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
  console.log(`Seeded ${SEED_RULES.length} curriculum rule sets`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
