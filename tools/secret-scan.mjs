import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([
  ".git",
  ".vercel",
  "coverage",
  "dist",
  "node_modules",
]);
const ignoredFiles = new Set([
  ".env.example",
  "package-lock.json",
  "secret-scan.mjs",
]);
const patterns = [
  { name: "Google API key", pattern: /AIza[0-9A-Za-z_-]{20,}/g },
  { name: "OpenAI-style key", pattern: /sk-[0-9A-Za-z_-]{16,}/g },
  {
    name: "Private key",
    pattern: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g,
  },
  {
    name: "Supabase service-role token",
    pattern: /service_role["'\s:=]+eyJ[A-Za-z0-9_-]+/gi,
  },
  {
    name: "GitHub token",
    pattern: /(?:ghp|github_pat)_[0-9A-Za-z_]{20,}/g,
  },
];

let findings = 0;

function scan(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignoredDirectories.has(entry.name)) {
      continue;
    }

    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      continue;
    }
    if (entry.isDirectory()) {
      scan(target);
      continue;
    }
    if (
      !entry.isFile() ||
      ignoredFiles.has(entry.name) ||
      fs.statSync(target).size > 1_000_000
    ) {
      continue;
    }

    const content = fs.readFileSync(target, "utf8");
    for (const { name, pattern } of patterns) {
      pattern.lastIndex = 0;
      if (pattern.test(content)) {
        findings += 1;
        console.error(`SECRET ${name}: ${path.relative(root, target)}`);
      }
    }
  }
}

scan(root);
console.log(`Secret scan: ${findings} finding(s)`);
process.exitCode = findings === 0 ? 0 : 1;
