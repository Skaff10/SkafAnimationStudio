// Visual Quality Standard Guardrail for SkafAnimationStudio
// Usage: node scripts/check-visual-standard.mjs [path1] [path2] ...
// With no arguments, automatically discovers all non-exempt directories under src/videos/
// and non-exempt files under channels/bobsaysso/{environments,characters}/.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Always verify Bridge integrity first; never skip.
const bridgeCheck = spawnSync(process.execPath, [path.resolve("scripts/verify-bridge-integrity.mjs")], {
  stdio: "inherit",
});
if (bridgeCheck.status !== 0) {
  process.exit(bridgeCheck.status || 1);
}

const LEGACY_EXEMPT_VIDEOS = new Set([
  "bridge",
  "futureMessage",
  "gravity",
  "rexIntern",
  "secondMoon",
  "secret25thHour",
  "sharedDoorDream",
  "sockHostage",
  "timePause",
]);

const LEGACY_EXEMPT_CHANNEL_ENVS = new Set([
  "corporateOffice.ts",
  "dreamField.ts",
  "frozenStreet.ts",
  "garageLab.ts",
  "index.ts",
  "modernCity.ts",
  "nightApartment.ts",
  "parkingGarage.ts",
  "researchFacility.ts",
  "seatClearance.ts", // pure staging validator, not a scene builder
  "spaceOrbit.ts",
  "suburbanLivingRoom.ts",
  "timeLab.ts",
]);

const LEGACY_EXEMPT_CHANNEL_CHARS = new Set([
  "dreamCast.ts",
  "futureCast.ts",
  "index.ts",
  "moonCast.ts",
  "nightGuardCast.ts",
  "officeCast.ts",
  "siegeCast.ts",
  "timeCast.ts",
]);

function walkTs(target, out = []) {
  if (!fs.existsSync(target)) return out;
  const st = fs.statSync(target);
  if (st.isFile()) {
    if (/\.(ts|tsx)$/.test(target)) out.push(target);
    return out;
  }
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    walkTs(path.join(target, entry.name), out);
  }
  return out;
}

function discoverDefaultTargets() {
  const videoDirs = [];
  const videosRoot = path.resolve("src/videos");
  if (fs.existsSync(videosRoot)) {
    for (const entry of fs.readdirSync(videosRoot, { withFileTypes: true })) {
      if (entry.isDirectory() && !LEGACY_EXEMPT_VIDEOS.has(entry.name)) {
        videoDirs.push(path.join(videosRoot, entry.name));
      }
    }
  }

  const channelEnvFiles = [];
  const envRoot = path.resolve("../../channels/bobsaysso/environments");
  if (fs.existsSync(envRoot)) {
    for (const entry of fs.readdirSync(envRoot, { withFileTypes: true })) {
      if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name) && !LEGACY_EXEMPT_CHANNEL_ENVS.has(entry.name)) {
        channelEnvFiles.push(path.join(envRoot, entry.name));
      }
    }
  }

  const channelCharFiles = [];
  const charRoot = path.resolve("../../channels/bobsaysso/characters");
  if (fs.existsSync(charRoot)) {
    for (const entry of fs.readdirSync(charRoot, { withFileTypes: true })) {
      if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name) && !LEGACY_EXEMPT_CHANNEL_CHARS.has(entry.name)) {
        channelCharFiles.push(path.join(charRoot, entry.name));
      }
    }
  }

  return { videoDirs, channelEnvFiles, channelCharFiles };
}

const args = process.argv.slice(2);
const issues = [];
let files = [];
let discoveredDirs = [];
let discoveredChannelEnvs = [];
let discoveredChannelChars = [];

if (args.length > 0) {
  const explicitTargets = args.map((p) => path.resolve(p));
  files = explicitTargets.flatMap((t) => walkTs(t));
  for (const t of explicitTargets) {
    if (fs.existsSync(t) && fs.statSync(t).isDirectory() && t.includes(`${path.sep}videos${path.sep}`)) {
      discoveredDirs.push(t);
    }
  }
} else {
  const disc = discoverDefaultTargets();
  discoveredDirs = disc.videoDirs;
  discoveredChannelEnvs = disc.channelEnvFiles;
  discoveredChannelChars = disc.channelCharFiles;
  files = [
    ...discoveredDirs.flatMap((d) => walkTs(d)),
    ...discoveredChannelEnvs,
    ...discoveredChannelChars,
  ];
}

if (files.length === 0) {
  console.error("Visual Quality Check FAILED: no .ts/.tsx files found to verify.");
  process.exit(1);
}

const relOf = (f) => path.relative(process.cwd(), f).replace(/\\/g, "/");

for (const file of files) {
  const rel = relOf(file);
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const ln = idx + 1;

    // 1. Ban raw MeshStandardMaterial
    if (/new\s+THREE\.MeshStandardMaterial\b/.test(line)) {
      issues.push(`${rel}:${ln} — Raw THREE.MeshStandardMaterial detected. Use twoTone(MeshLambertMaterial/MeshPhongMaterial) or lam().`);
    }

    // 2. Ban broken cInf values in (0, 4) in assignments, object literals, or JSX props
    const cInfMatch = line.match(/\bcInf\s*(?:[:=]\s*|\=\{\s*)([0-9]*\.?[0-9]+)/);
    if (cInfMatch) {
      const val = Number(cInfMatch[1]);
      if (val > 0 && val < 4) {
        issues.push(`${rel}:${ln} — Invalid cInf=${val}. Values in (0, 4) silently disable LensBlur; use DOF_PRESETS (0, 6, 11, 14, 16).`);
      }
    }

    // 3. Ban downgraded shadow maps (1024 or 512)
    if (/shadow\.mapSize\.set\(\s*(512|1024)\b/.test(line)) {
      issues.push(`${rel}:${ln} — Downgraded shadow map size detected. Use StudioLightingRig (4096x4096).`);
    }

    // 4. Ban legacy `new Fx(` substitution in non-exempt compositions
    if (/\bnew\s+Fx\b/.test(line)) {
      issues.push(`${rel}:${ln} — Legacy "new Fx()" detected. Use StudioCastStage instead.`);
    }
  });

  // 5. Composition checks (any .tsx containing <ThreeCanvas)
  if (file.endsWith(".tsx") && /<ThreeCanvas\b/.test(text)) {
    if (!/<StudioPostPipeline\b/.test(text)) {
      issues.push(`${rel}:1 — Composition does not mount <StudioPostPipeline>.`);
    }
    if (!/\b(StudioCastStage|Studio3DCharacter)\b/.test(text)) {
      issues.push(`${rel}:1 — Composition does not use StudioCastStage or Studio3DCharacter; characters must not float.`);
    }
    if (!/\bapplyCamera\b/.test(text) || !/\bDOF_PRESETS\b/.test(text)) {
      issues.push(`${rel}:1 — Composition must use applyCamera and DOF_PRESETS from StudioCamera.`);
    }
    if (
      (/\bStudioActorPlacement\b/.test(text) || /\.stage\.update\b/.test(text)) &&
      !(
        /\b(drawBobCharacter|drawBob|drawJack|drawCal|renderBob|createCharacterBlueprint|Studio3DCharacter)\b/.test(text) ||
        (/\bshadedFill\b/.test(text) && /\binkRing\b/.test(text))
      )
    ) {
      issues.push(
        `${rel}:1 — Composition renders actors without mainCast (drawBob/drawJack/drawCal), drawBobCharacter, or Bridge Pen shading (shadedFill + inkRing).`
      );
    }
  }
}

// 6. Directory-level check for every discovered video directory
for (const dir of discoveredDirs) {
  const dirFiles = walkTs(dir);
  const combined = dirFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const relDir = relOf(dir);
  if (!/\bStudioLightingRig\b/.test(combined)) {
    issues.push(`${relDir} — Missing StudioLightingRig (required for 4096x4096 shadows, TONE/CHAR sync, and untone() sky/fog).`);
  }
  if (!/\b(twoTone|lam|Batch)\b/.test(combined)) {
    issues.push(`${relDir} — Missing Bridge-based world shading/building (twoTone / lam / Batch).`);
  }
}

// 7. New channel environment files
for (const envFile of discoveredChannelEnvs) {
  const text = fs.readFileSync(envFile, "utf8");
  const rel = relOf(envFile);
  if (!/\bStudioLightingRig\b/.test(text)) {
    issues.push(`${rel}:1 — New channel environment must use StudioLightingRig.`);
  }
  if (!/\b(twoTone|lam)\b/.test(text)) {
    issues.push(`${rel}:1 — New channel environment must use twoTone() or lam() materials.`);
  }
}

// 8. New channel character files
for (const charFile of discoveredChannelChars) {
  const text = fs.readFileSync(charFile, "utf8");
  const rel = relOf(charFile);
  if (
    !(
      /\b(drawBobCharacter|drawBob|drawJack|drawCal|renderBob|createCharacterBlueprint|Studio3DCharacter)\b/.test(text) ||
      (/\bshadedFill\b/.test(text) && /\binkRing\b/.test(text))
    )
  ) {
    issues.push(
      `${rel}:1 — New channel character must use mainCast (drawBob/drawJack/drawCal), drawBobCharacter, or Bridge Pen craft (shadedFill + inkRing).`
    );
  }
}

if (issues.length > 0) {
  console.error(`Visual Quality Check FAILED (${issues.length} issue${issues.length === 1 ? "" : "s"}):\n`);
  for (const issue of issues) console.error("  - " + issue);
  process.exit(1);
}

console.log(
  `Visual Quality Check PASSED (${files.length} file${files.length === 1 ? "" : "s"} across ${discoveredDirs.length || 1} target group${discoveredDirs.length === 1 ? "" : "s"} verified).`
);
