import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(__dirname, "..", "data", "shop-live.html"), "utf8");
const slugs = [...new Set([...html.matchAll(/href="(\/product\/[^"]+)"/g)].map((m) => m[1]))];

for (const slug of slugs) {
  const idx = html.indexOf(slug);
  const chunk = html.slice(idx, idx + 1500);
  const pm = chunk.match(/\$([0-9]+\.[0-9]{2})/);
  if (!pm) continue;
  const price = parseFloat(pm[1]);
  if (price >= 220 && price <= 300) {
    console.log(`${pm[1]}\t${slug}`);
  }
}
