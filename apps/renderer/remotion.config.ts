import { Config } from "@remotion/cli/config";
import fs from "node:fs";
import path from "node:path";

const tmpDir = process.env.REMOTION_TMP || path.resolve("D:/SkafAnimationStudio/.temp/remotion");
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = tmpDir;
process.env.TMP = tmpDir;

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
Config.setBrowserExecutable("C:/Program Files/Google/Chrome/Application/chrome.exe");

Config.overrideWebpackConfig((currentConfiguration) => {
  return {
    ...currentConfiguration,
    resolve: {
      ...currentConfiguration.resolve,
      modules: [
        ...(currentConfiguration.resolve?.modules ?? ["node_modules"]),
        path.resolve("./node_modules"),
      ],
      alias: {
        ...currentConfiguration.resolve?.alias,
        "@skaf/studio": path.resolve("./src/studio/index.ts"),
        "@channel/bobsaysso": path.resolve("../../channels/bobsaysso"),
        three: path.resolve("./node_modules/three"),
      },
    },
  };
});
