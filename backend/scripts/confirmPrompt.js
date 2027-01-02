import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

export async function confirmPrompt(promptText = 'Type "yes" to continue: ') {
  const rl = readline.createInterface({ input, output });
  try {
    const answer = await rl.question(`\n${promptText}`);
    return answer.trim().toLowerCase() === "yes";
  } finally {
    rl.close();
  }
}

export function normalizeSemObject(raw) {
  if (!raw) return {};
  const obj = raw instanceof Map ? Object.fromEntries(raw.entries()) : raw;
  const out = {};
  for (const key of Object.keys(obj).sort()) {
    const arr = Array.isArray(obj[key]) ? obj[key] : [];
    out[key] = [...new Set(arr.map((c) => String(c || "").trim().toUpperCase()).filter(Boolean))].sort();
  }
  return out;
}

export function printListPreview(lines, limit = 20) {
  if (lines.length === 0) return;
  for (const line of lines.slice(0, limit)) {
    console.log(`  ${line}`);
  }
  if (lines.length > limit) {
    console.log(`  ...and ${lines.length - limit} more`);
  }
}
