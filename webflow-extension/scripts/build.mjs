import { build, context } from "esbuild";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, isAbsolute, relative, resolve } from "node:path";

const watch = process.argv.includes("--watch");
const reviewArg = process.argv.indexOf("--review-dir");
const reviewDir = reviewArg === -1 ? null : process.argv[reviewArg + 1];
if (reviewArg !== -1 && (!reviewDir || watch)) throw new Error("Provide a private review directory for a production build.");
if (reviewDir) {
  const relativeToPublic = relative(resolve("public"), resolve(reviewDir));
  if (!isAbsolute(relativeToPublic) && relativeToPublic !== ".." && !relativeToPublic.startsWith("../") && !relativeToPublic.startsWith("..\\")) {
    throw new Error("The review directory must be outside the production public directory.");
  }
}
await Promise.all([
  rm("public/index.js.map", { force: true }),
  rm("public/index.css.map", { force: true }),
  rm("public/style.css", { force: true })
]);

const options = {
  entryPoints: ["src/index.tsx"],
  outfile: "public/index.js",
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  define: {
    "process.env.NODE_ENV": '"production"'
  },
  drop: watch ? [] : ["console", "debugger"],
  legalComments: "inline",
  logLevel: "info",
};

if (watch) {
  const buildContext = await context(options);
  await buildContext.watch();
  console.log("Watching Webflow extension source...");
} else if (reviewDir) {
  const { outputFiles } = await build({ ...options, sourcemap: "external", write: false });
  await mkdir(reviewDir, { recursive: true });
  await Promise.all(outputFiles.map((file) => {
    const destination = file.path.endsWith(".map") ? resolve(reviewDir, basename(file.path)) : file.path;
    return writeFile(destination, file.contents);
  }));
} else {
  await build(options);
}
