// Render a short test video (default frames 0..89 = 3s at 30fps) with REMOTION_TMP on D: and ANGLE GL.
// Usage: node scripts/render-test.mjs [outMp4] [startFrame] [endFrame] [scale]
import fs from "node:fs";
import path from "node:path";

const tmpDir = process.env.REMOTION_TMP || path.resolve("D:/SkafAnimationStudio/.temp/remotion");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = tmpDir;

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const [outMp4 = "../../renders/bridge/test_3s.mp4", startF = "0", endF = "89", scale = "0.5"] = process.argv.slice(2);
fs.mkdirSync(path.dirname(path.resolve(outMp4)), { recursive: true });

const browserExecutable = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chromiumOptions = { gl: "angle" };

const t0 = Date.now();
const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});
console.log("Bundled in", ((Date.now() - t0) / 1000).toFixed(1) + "s");

const composition = await selectComposition({
  serveUrl,
  id: process.env.BRIDGE_COMP || "BridgeShort",
  browserExecutable,
  chromiumOptions,
});

const t1 = Date.now();
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 18,
  scale: Number(scale),
  frameRange: [Number(startF), Number(endF)],
  outputLocation: path.resolve(outMp4),
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
});
console.log("Rendered", outMp4, "in", ((Date.now() - t1) / 1000).toFixed(1) + "s");
