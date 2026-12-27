import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8").replace(/\n$/, "");

const template = fs.readFileSync(path.join(root, "index.src.html"), "utf8");
const css = read("css/style.css");
const core = read("src/core.js");
const appDir = path.join(root, "src/app");
const appFiles = fs.readdirSync(appDir)
  .filter((f) => f.endsWith(".js"))
  .sort();
const app = appFiles.map((f) => read(path.join("src/app", f))).join("\n");

const out = template
  .replace("/*@CSS@*/", () => css)
  .replace("/*@CORE@*/", () => core)
  .replace("/*@APP@*/", () => app);

const outPath = path.join(root, "index.html");
fs.writeFileSync(outPath, out, "utf8");
console.log(`Built index.html (${Buffer.byteLength(out, "utf8")} bytes) from css/style.css, src/core.js, and ${appFiles.length} app modules.`);
