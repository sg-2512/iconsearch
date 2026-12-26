const { readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join, resolve } = require("node:path");
const ts = require("typescript");
const { transformWithTs } = require("@formatjs/ts-transformer");

const root = resolve(__dirname, "..");
const sourceRoot = join(root, "src");
const messages = new Map();
const extractMessages = transformWithTs(ts, {
  overrideIdFn: "[sha512:contenthash:base64:6]",
  onMsgExtracted(file, descriptors) {
    for (const { id, defaultMessage, description } of descriptors) {
      const value = { defaultMessage, description };
      if (messages.has(id) && JSON.stringify(messages.get(id)) !== JSON.stringify(value)) {
        throw new Error(`Conflicting translation message ${id} in ${file}`);
      }
      messages.set(id, value);
    }
  },
});

for (const name of readdirSync(sourceRoot, { recursive: true }).sort()) {
  if (!/\.tsx?$/.test(name)) continue;
  const file = join(sourceRoot, name);
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  ts.transform(source, [extractMessages]).dispose();
}
if (!messages.size) throw new Error("No Canva translation messages were found.");

const sorted = Object.fromEntries([...messages.keys()].sort().map((id) => [id, messages.get(id)]));
writeFileSync(join(root, "translations.json"), JSON.stringify(sorted, null, 2) + "\n");
