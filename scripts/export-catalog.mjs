import https from "https";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "data");
const outFile = path.join(outDir, "catalog.json");

fs.mkdirSync(outDir, { recursive: true });

function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "User-Agent": "Mozilla/5.0 SmartLaybuyExport" } }, (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      })
      .on("error", reject);
  });
}

/** Decode JS/JSON string escapes commonly used in the bundled page payload. */
function unescapePayload(s) {
  return s
    .replace(/\\u002F/gi, "/")
    .replace(/\\u003C/gi, "<")
    .replace(/\\u003E/gi, ">")
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

const html = await fetchHtml("https://smartlaybuy.com/");
const marker = 'id=\\"flx-catalog-data\\">';
const start = html.indexOf(marker);
if (start === -1) {
  console.error("Catalog marker not found");
  process.exit(1);
}

const jsonStart = start + marker.length;
const endMarker = "</script>";
// In the escaped payload the closing tag appears as <\u002Fscript> after unescape,
// or as <\/script> / </script> variants.
let raw = html.slice(jsonStart);
const endCandidates = [
  raw.indexOf('\\u002Fscript>'),
  raw.indexOf("<\\/script>"),
  raw.indexOf("</script>"),
  raw.indexOf('\\"</script>'),
];
const endIdx = endCandidates.filter((i) => i >= 0).sort((a, b) => a - b)[0];
if (endIdx === undefined) {
  console.error("Could not find end of catalog script");
  process.exit(1);
}

let jsonText = raw.slice(0, endIdx);
// Trim trailing escapes that belong to the closing tag wrapper
jsonText = jsonText.replace(/\\s*$/, "").replace(/\\+$/, "");
if (jsonText.endsWith("\\")) jsonText = jsonText.slice(0, -1);

// The JSON array itself uses \" for quotes inside the outer escaped string
jsonText = unescapePayload(jsonText);

// If still double-escaped quotes at edges
if (!jsonText.trimStart().startsWith("[")) {
  console.error("Parsed payload did not start with [");
  console.error(jsonText.slice(0, 200));
  process.exit(1);
}

const products = JSON.parse(jsonText);
fs.writeFileSync(outFile, JSON.stringify(products, null, 2));
console.log(`Wrote ${products.length} products to ${outFile}`);
