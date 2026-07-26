import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const yazl = require("yazl");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const out = path.resolve(root, "..", "smartlaybuy-hostinger.zip");

const excludeDirs = new Set([".git", "node_modules", ".next", ".agents", ".claude", ".windsurf"]);
const excludeNames = new Set([".env", ".env.local", "tsconfig.tsbuildinfo"]);

function shouldSkip(name) {
  if (excludeDirs.has(name)) return true;
  if (excludeNames.has(name)) return true;
  if (name.startsWith(".env") && !name.includes("example") && !name.includes("hostinger")) return true;
  if (name.endsWith(".db") || name.endsWith(".db-journal")) return true;
  return false;
}

function walk(dir, baseRel = "") {
  const entries = [];
  for (const name of fs.readdirSync(dir)) {
    if (shouldSkip(name)) continue;
    const full = path.join(dir, name);
    const rel = baseRel ? `${baseRel}/${name}` : name;
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      entries.push({ type: "dir", full, rel: rel.replace(/\\/g, "/") });
      entries.push(...walk(full, rel));
    } else if (st.isFile()) {
      entries.push({ type: "file", full, rel: rel.replace(/\\/g, "/") });
    }
  }
  return entries;
}

const zip = new yazl.ZipFile();
const entries = walk(root);

for (const e of entries) {
  if (e.type === "dir") {
    zip.addEmptyDirectory(`${e.rel}/`, { mode: 0o755 });
  } else {
    const mode = e.rel.endsWith(".sh") ? 0o755 : 0o644;
    zip.addFile(e.full, e.rel, { mode });
  }
}

await new Promise((resolve, reject) => {
  zip.outputStream
    .pipe(fs.createWriteStream(out))
    .on("close", resolve)
    .on("error", reject);
  zip.end();
});

const size = fs.statSync(out).size;
console.log(`Wrote ${out} (${size} bytes), entries=${entries.length}`);
