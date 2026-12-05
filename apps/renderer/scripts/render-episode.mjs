// Mandatory gated production render entry point for SkafAnimationStudio.
// Usage: npm run render:episode -- <CompositionId> <outMp4> [--dry-run] [extra remotion args...]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rawArgs = process.argv.slice(2);
const dryRun = rawArgs.includes("--dry-run");
const args = rawArgs.filter((a) => a !== "--dry-run");
const [compositionId, outMp4, ...extraArgs] = args;

if (!compositionId || !outMp4) {
  console.error("Usage: npm run render:episode -- <CompositionId> <outMp4> [--dry-run] [extra remotion args...]");
  process.exit(1);
}

const tmpDir = process.env.REMOTION_TMP || path.resolve("D:/SkafAnimationStudio/.temp/remotion");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP = tmpDir;

const npmBin = process.platform === "win32" ? "npm.cmd" : "npm";
const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";

function runGate(label, cmd, cmdArgs, useShell = false) {
  console.log(`\n[render:episode] Running ${label}...`);
  const res = spawnSync(cmd, cmdArgs, {
    stdio: "inherit",
    shell: useShell,
    env: process.env,
  });
  if (res.status !== 0) {
    console.error(`\n[render:episode] BLOCKED: ${label} failed with exit code ${res.status ?? 1}.`);
    process.exit(res.status || 1);
  }
}

// 1. TypeScript validation
runGate("TypeScript check (npm run typecheck)", npmBin, ["run", "typecheck"], process.platform === "win32");

// 2. Bridge integrity protection
runGate("Bridge integrity check", process.execPath, [path.resolve("scripts/verify-bridge-integrity.mjs")]);

// 3. Visual quality guardrail (auto-discovers all non-exempt episodes)
runGate("Visual quality guardrail", process.execPath, [path.resolve("scripts/check-visual-standard.mjs")]);

if (dryRun) {
  console.log("\n[render:episode] PRE-RENDER GATE PASSED (dry-run; Remotion render skipped).");
  process.exit(0);
}

const outResolved = path.resolve(outMp4);
fs.mkdirSync(path.dirname(outResolved), { recursive: true });

console.log(`\n[render:episode] All gates passed. Rendering ${compositionId} -> ${outResolved}`);
const renderRes = spawnSync(
  npxBin,
  [
    "remotion",
    "render",
    "src/index.ts",
    compositionId,
    outResolved,
    "--gl=angle",
    "--codec=h264",
    "--crf=18",
    ...extraArgs,
  ],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  }
);

process.exit(renderRes.status ?? 1);
