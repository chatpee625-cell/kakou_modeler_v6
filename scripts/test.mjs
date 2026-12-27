import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

let failed = 0;
const assert = (cond, msg) => {
  if (!cond) {
    console.error("FAIL:", msg);
    failed++;
  }
};

// 1. Check build output matches sources
const template = read("index.src.html");
const css = read("css/style.css").replace(/\n$/, "");
const coreSrc = read("src/core.js").replace(/\n$/, "");
const appFiles = fs
  .readdirSync(path.join(root, "src/app"))
  .filter((f) => f.endsWith(".js"))
  .sort();
const appSrc = appFiles
  .map((f) => read(path.join("src/app", f)).replace(/\n$/, ""))
  .join("\n");
const expectedHtml = template
  .replace("/*@CSS@*/", () => css)
  .replace("/*@CORE@*/", () => coreSrc)
  .replace("/*@APP@*/", () => appSrc);
const builtHtml = read("index.html");
assert(
  builtHtml === expectedHtml,
  "index.html is out of sync with src/ — run `npm run build`"
);
console.log(
  `[build] index.html sync: ${builtHtml === expectedHtml ? "PASS" : "FAIL"} (${Buffer.byteLength(builtHtml, "utf8")} bytes)`
);

// 2. Syntax check
try {
  new Function(coreSrc);
  new Function(`(()=>{\n${appSrc}\n})();`);
  const scripts = [...builtHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(
    (m) => m[1]
  );
  assert(scripts.length === 2, `Expected 2 <script> blocks, got ${scripts.length}`);
  scripts.forEach((s) => new Function(s));
  console.log("[syntax] core.js, app/*.js, index.html scripts: PASS");
} catch (e) {
  console.error("FAIL: Syntax error:", e.message);
  process.exit(1);
}

// 3. Load CORE in isolated VM (zero DOM dependency)
const sandbox = {
  console,
  Math,
  Float32Array,
  Int32Array,
  Uint8Array,
  Array,
  Object,
  Map,
  Set,
  Number,
  String,
  JSON,
  performance,
};
vm.createContext(sandbox);
vm.runInContext(`${coreSrc}\nglobalThis.CORE = CORE;`, sandbox);
const CORE = sandbox.CORE;
const triCount = (r) => r.pos.length / 9;

// 4. All stocks build cleanly
const stockKeys = Object.keys(CORE.STOCKS);
let stockErr = 0;
for (const k of stockKeys) {
  const s = { type: k };
  for (const [pk, , pv] of CORE.STOCKS[k].p) s[pk] = pv;
  const r = CORE.build({ stock: s, features: [] });
  const errs = (r.errs || []).filter(Boolean);
  if (!triCount(r) || errs.length) {
    console.error(`FAIL: stock ${k} -> tris=${triCount(r)} errs=${JSON.stringify(errs)}`);
    stockErr++;
  }
}
assert(stockErr === 0, `Stock build errors: ${stockErr}`);
console.log(`[stocks] All ${stockKeys.length} stocks build cleanly: ${stockErr === 0 ? "PASS" : "FAIL"}`);

// 5. All feature types have FICO icons
const panelSrc = read("src/app/04-panel.js");
const ficoMatch = panelSrc.match(/const FICO=\{([\s\S]*?)\};/);
assert(!!ficoMatch, "FICO map not found in src/app/04-panel.js");
const ficoObj = ficoMatch ? new Function(`return {${ficoMatch[1]}}`)() : {};
const allTypes = Object.keys(CORE.TYPES);
const missingIcons = allTypes.filter((k) => !ficoObj[k]);
assert(missingIcons.length === 0, `Missing FICO icons: ${missingIcons.join(",")}`);
console.log(`[icons] FICO coverage ${allTypes.length - missingIcons.length}/${allTypes.length}: ${missingIcons.length === 0 ? "PASS" : "FAIL"}`);

// 6. Overlapping holes + mixed features CSG check
const overlapPlate = {
  stock: { type: "plate", L: 150, W: 120, T: 12 },
  features: [
    { type: "hole", face: "top", x: 45, y: 50, d: 24, depth: 0 },
    { type: "hole", face: "top", x: 58, y: 50, d: 24, depth: 0 },
    { type: "cbore", face: "top", x: 110, y: 85, d: 8, D: 16, cd: 5, depth: 0 },
    { type: "csink", face: "top", x: 110, y: 35, d: 8, D: 16, depth: 0 },
    { type: "rect", face: "top", x: 25, y: 95, w: 20, h: 14, r: 2, depth: 0 },
    { type: "slot", face: "top", x: 75, y: 95, w: 10, l: 28, a: 0, depth: 0 },
    { type: "round", edge: "back/bottom", r: 10 },
    { type: "chamfer", edge: "bottom/front", c: 8 },
  ],
};
const rOv = CORE.build(overlapPlate);
const ovErrs = (rOv.errs || []).filter(Boolean);
assert(ovErrs.length === 0 && triCount(rOv) > 500 && rOv.vol > 150 && rOv.vol < 220, "Overlap+mixed plate failed");
console.log(`[csg] Overlap+mixed plate: tris=${triCount(rOv)}, vol=${rOv.vol.toFixed(2)} cm3, errs=${ovErrs.length}`);

// 7. Zero-part template present & guard checks
const sheetsSrc = read("src/app/06-sheets.js");
assert(sheetsSrc.includes("id:'empty'"), "Empty workbench template missing");
const stateSrc = read("src/app/01-state.js");
assert(!stateSrc.includes("if(!out.length)return defModel()"), "norm() still rejects empty parts");
console.log("[empty] Zero-part template & norm() guard: PASS");

// 8. Performance benchmark sanity
const plate48 = {
  stock: { type: "plate", L: 400, W: 300, T: 12 },
  features: Array.from({ length: 48 }, (_, i) => ({
    type: "hole",
    face: "top",
    x: 35 + (i % 8) * 47,
    y: 35 + Math.floor(i / 8) * 46,
    d: 14,
    depth: 0,
  })),
};
CORE.build(plate48); // warmup
const t0 = performance.now();
const r48 = CORE.build(plate48);
const ms48 = performance.now() - t0;
console.log(`[bench] 48-hole plate: ${ms48.toFixed(1)} ms | tris=${triCount(r48)} | vol=${r48.vol.toFixed(2)} cm3`);

if (failed > 0) {
  console.error(`\nTest suite failed with ${failed} error(s).`);
  process.exit(1);
}
console.log("\nAll checks passed.");
