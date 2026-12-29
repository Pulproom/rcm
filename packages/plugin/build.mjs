import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { buildMaskToolSources } from "./build-mask-tools.mjs";
import { pluginBanner, pluginNotesDefine, PLUGIN_VERSION } from "./build-banner.mjs";
import { assertHtmlScriptSafe, makeHtmlScriptSafe } from "./html-script-safe.mjs";

async function finishPluginBundle(file) {
  const safe = makeHtmlScriptSafe(await readFile(file, "utf8"));
  assertHtmlScriptSafe(safe, file);
  await writeFile(file, safe);
}

const banner = pluginBanner({ updateUrl: process.env.RCM_DEV_UPDATE_URL, dev: true });
const testArtifact = process.argv[2] === "--test-artifact";
if (process.argv.length > (testArtifact ? 3 : 2)) throw new Error("Usage: node build.mjs [--test-artifact]");
const packageDir = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(packageDir, "dist");
const testDir = resolve(packageDir, "..", "..", "artifacts", "test");
if (dirname(distDir) !== packageDir || dirname(dirname(testDir)) !== dirname(dirname(packageDir))) {
  throw new Error("Build output escaped the RCM workspace");
}

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await build({
  absWorkingDir: packageDir,
  entryPoints: ["src/index.ts"],
  outfile: join(distDir, "risu-cognitive-memory.js"),
  bundle: true,
  format: "iife",
  target: "es2022",
  banner: { js: banner },
  define: {
    ...pluginNotesDefine,
    __RCM_EARLY_NEW_YEAR__: String(Boolean(process.env.RCM_DEV_UPDATE_URL) && process.env.RCM_EARLY_NEW_YEAR === "1"),
  },
  minify: false,
  sourcemap: true,
});
await finishPluginBundle(join(distDir, "risu-cognitive-memory.js"));
if (testArtifact) {
  await rm(testDir, { recursive: true, force: true });
  await mkdir(testDir, { recursive: true });
  await build({
    absWorkingDir: packageDir,
    entryPoints: ["src/index.ts"],
    outfile: join(testDir, `risu-cognitive-memory-v${PLUGIN_VERSION}.js`),
    bundle: true,
    format: "iife",
    target: "es2022",
    banner: { js: banner },
    define: pluginNotesDefine,
    minify: true,
    sourcemap: false,
  });
  await finishPluginBundle(join(testDir, `risu-cognitive-memory-v${PLUGIN_VERSION}.js`));
}
await buildMaskToolSources();
