// SHA-256 integrity verifier for apps/renderer/src/videos/bridge/
// Normal mode: verifies every file in src/videos/bridge/ against scripts/bridge-integrity.json.
// Init mode (--init-baseline): writes baseline ONLY if missing, or if --force-approved is explicitly passed.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BRIDGE_DIR = path.resolve("src/videos/bridge");
const MANIFEST_PATH = path.resolve(process.env.BRIDGE_MANIFEST || "scripts/bridge-integrity.json");

function collectFiles(dir, base = dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, base, out);
    } else if (entry.isFile()) {
      out.push({
        rel: path.relative(base, full).replace(/\\/g, "/"),
        full,
      });
    }
  }
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

if (!fs.existsSync(BRIDGE_DIR)) {
  console.error(`Bridge Integrity Check FAILED: directory missing: ${BRIDGE_DIR}`);
  process.exit(1);
}

const currentFiles = collectFiles(BRIDGE_DIR);
const currentMap = Object.fromEntries(currentFiles.map((f) => [f.rel, sha256(f.full)]));

const args = new Set(process.argv.slice(2));
if (args.has("--init-baseline")) {
  if (fs.existsSync(MANIFEST_PATH) && !args.has("--force-approved")) {
    console.error(
      `Refusing to overwrite existing baseline at ${MANIFEST_PATH}. Intentional Bridge updates require explicit approval and --force-approved.`
    );
    process.exit(1);
  }
  const payload = {
    protectedRoot: "apps/renderer/src/videos/bridge",
    algorithm: "sha256",
    files: currentMap,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Bridge integrity baseline written (${currentFiles.length} files) -> ${MANIFEST_PATH}`);
  process.exit(0);
}

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error(`Bridge Integrity Check FAILED: manifest missing at ${MANIFEST_PATH}.`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const expectedMap = manifest.files || {};
const issues = [];

for (const [rel, expectedHash] of Object.entries(expectedMap)) {
  if (!(rel in currentMap)) {
    issues.push(`DELETED: src/videos/bridge/${rel}`);
  } else if (currentMap[rel] !== expectedHash) {
    issues.push(`MODIFIED: src/videos/bridge/${rel} (sha256 mismatch)`);
  }
}

for (const rel of Object.keys(currentMap)) {
  if (!(rel in expectedMap)) {
    issues.push(`UNEXPECTED FILE: src/videos/bridge/${rel}`);
  }
}

if (issues.length > 0) {
  console.error(`Bridge Integrity Check FAILED (${issues.length} issue${issues.length === 1 ? "" : "s"}):\n`);
  for (const issue of issues) console.error("  - " + issue);
  console.error("\nProtected Bridge files must not be modified without explicit approval.");
  process.exit(1);
}

console.log(`Bridge Integrity Check PASSED (${currentFiles.length} files verified).`);
