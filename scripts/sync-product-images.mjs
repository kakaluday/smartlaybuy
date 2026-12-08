/**
 * Download catalogue product images and store optimised WebP copies under
 * public/products/. Filenames are the first 16 hex chars of SHA-256(original URL),
 * which matches src/lib/image-hash.ts.
 *
 *   node scripts/sync-product-images.mjs
 *
 * Reads data/catalog.json (and any other product JSON in data/), plus
 * data/product-image-overrides.json for sibling reuse and replacement sources.
 * Safe to re-run: files that already exist are kept unless --force is passed.
 * Does not touch the database.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const dataDir = path.join(root, "data");
const outDir = path.join(root, "public", "products");
const manifestPath = path.join(dataDir, "product-image-manifest.json");
const overridesPath = path.join(dataDir, "product-image-overrides.json");

const MAX_EDGE = 1000;
const QUALITY = 80;
const CONCURRENCY = 8;
const FORCE = process.argv.includes("--force");
const LOW_RES_EDGE = 200;

function hashUrl(url) {
  return crypto.createHash("sha256").update(url).digest("hex").slice(0, 16);
}

function fileForUrl(url) {
  return `${hashUrl(url)}.webp`;
}

function publicPath(filename) {
  return `/products/${filename}`;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function collectProducts() {
  const products = [];
  const files = fs.readdirSync(dataDir).filter((name) => name.endsWith(".json"));
  for (const name of files) {
    if (name === "product-image-manifest.json" || name === "product-image-overrides.json" || name === "payment-links.json") {
      continue;
    }
    const parsed = readJson(path.join(dataDir, name));
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.products) ? parsed.products : null;
    if (!list) continue;
    for (const item of list) {
      if (!item || typeof item !== "object" || !item.id || !item.name) continue;
      products.push(item);
    }
  }
  const byId = new Map();
  for (const product of products) {
    if (!byId.has(product.id)) byId.set(product.id, product);
  }
  return [...byId.values()];
}

function urlsOf(product) {
  const urls = [];
  if (typeof product.img === "string" && product.img.trim()) urls.push(product.img.trim());
  if (Array.isArray(product.gallery)) {
    for (const entry of product.gallery) {
      if (typeof entry === "string" && entry.trim()) urls.push(entry.trim());
    }
  }
  return urls;
}

async function fetchImage(url) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(30000),
        headers: {
          "User-Agent": "SmartLaybuyImageSync/1.0",
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
      });
      if (response.status === 404 || response.status === 410 || response.status === 403) {
        const error = new Error(`HTTP ${response.status}`);
        error.permanent = true;
        throw error;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 64) throw new Error(`tiny response (${buffer.length} bytes)`);
      return buffer;
    } catch (error) {
      lastError = error;
      if (error && error.permanent) break;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
  throw lastError;
}

async function writeWebp(buffer, destination) {
  const temp = `${destination}.${process.pid}.part`;
  const image = sharp(buffer, { failOn: "none", animated: false }).rotate();
  const source = await image.metadata();
  await image
    .clone()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 4 })
    .toFile(temp);
  const saved = await sharp(temp).metadata();
  fs.renameSync(temp, destination);
  return {
    bytes: fs.statSync(destination).size,
    width: saved.width ?? 0,
    height: saved.height ?? 0,
    sourceWidth: source.width ?? 0,
    sourceHeight: source.height ?? 0,
  };
}

async function ensureWebp(url, stats) {
  const filename = fileForUrl(url);
  const destination = path.join(outDir, filename);
  if (!FORCE && fs.existsSync(destination) && fs.statSync(destination).size > 64) {
    const saved = await sharp(destination).metadata();
    stats.skipped += 1;
    return {
      filename,
      bytes: fs.statSync(destination).size,
      width: saved.width ?? 0,
      height: saved.height ?? 0,
      sourceWidth: saved.width ?? 0,
      sourceHeight: saved.height ?? 0,
      reused: true,
    };
  }
  const buffer = await fetchImage(url);
  const info = await writeWebp(buffer, destination);
  stats.downloaded += 1;
  return { filename, ...info, reused: false };
}

async function pool(items, worker) {
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => run()));
}

function loadOverrides() {
  if (!fs.existsSync(overridesPath)) return { reuse: [], sources: [] };
  const parsed = readJson(overridesPath);
  return {
    reuse: Array.isArray(parsed.reuse) ? parsed.reuse : [],
    sources: Array.isArray(parsed.sources) ? parsed.sources : [],
  };
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const products = collectProducts();
  const urls = new Set();
  for (const product of products) {
    for (const url of urlsOf(product)) urls.add(url);
  }
  const overrides = loadOverrides();
  const list = [...urls];
  console.log(`Products ${products.length}; unique image URLs ${list.length}`);

  const byUrl = {};
  const infoByFile = new Map();
  const failures = [];
  const stats = { downloaded: 0, skipped: 0 };
  let done = 0;

  await pool(list, async (url) => {
    try {
      const info = await ensureWebp(url, stats);
      byUrl[url] = publicPath(info.filename);
      infoByFile.set(info.filename, info);
    } catch (error) {
      failures.push({ url, error: error instanceof Error ? error.message : String(error) });
    } finally {
      done += 1;
      if (done % 100 === 0 || done === list.length) {
        console.log(`  ${done}/${list.length}  downloaded ${stats.downloaded}  skipped ${stats.skipped}  failed ${failures.length}`);
      }
    }
  });

  const promotions = [];
  for (const product of products) {
    const entries = urlsOf(product)
      .filter((url) => byUrl[url])
      .map((url) => {
        const filename = path.basename(byUrl[url]);
        const info = infoByFile.get(filename);
        return { url, filename, info, edge: info ? Math.max(info.width, info.height) : 0 };
      });
    const best = entries.reduce((winner, entry) => (!winner || entry.edge > winner.edge ? entry : winner), null);
    if (!best || best.edge < LOW_RES_EDGE) continue;
    for (const entry of entries) {
      if (!entry.info || entry.edge >= LOW_RES_EDGE || entry.filename === best.filename) continue;
      fs.copyFileSync(path.join(outDir, best.filename), path.join(outDir, entry.filename));
      infoByFile.set(entry.filename, { ...best.info, filename: entry.filename });
      promotions.push({
        externalId: product.id,
        name: product.name,
        from: `${entry.edge}px`,
        to: `${best.edge}px`,
      });
    }
  }

  const bySlug = {};
  const byExternalId = {};
  const replacements = [];

  function assign(target, filePath, record) {
    const sourceFile = path.join(outDir, path.basename(filePath));
    for (const slug of target.slugs || []) bySlug[slug] = filePath;
    for (const id of target.externalIds || []) byExternalId[id] = filePath;
    for (const url of target.mapUrls || []) {
      if (!url) continue;
      const filename = fileForUrl(url);
      const destination = path.join(outDir, filename);
      if (path.resolve(destination) !== path.resolve(sourceFile)) fs.copyFileSync(sourceFile, destination);
      byUrl[url] = publicPath(filename);
    }
    replacements.push({ ...record, file: filePath });
  }

  async function materialiseSource(source) {
    const crop = source.crop;
    const key = crop ? `${source.sourceUrl}#${JSON.stringify(crop)}` : source.sourceUrl;
    const filename = fileForUrl(key);
    const destination = path.join(outDir, filename);
    let buffer = await fetchImage(source.sourceUrl);
    if (crop) {
      const meta = await sharp(buffer, { failOn: "none" }).metadata();
      const width = meta.width || 0;
      const height = meta.height || 0;
      const left = Math.max(0, Math.min(width - 1, Math.round(crop.left * width)));
      const top = Math.max(0, Math.min(height - 1, Math.round(crop.top * height)));
      const cropWidth = Math.max(1, Math.min(width - left, Math.round(crop.width * width)));
      const cropHeight = Math.max(1, Math.min(height - top, Math.round(crop.height * height)));
      buffer = await sharp(buffer, { failOn: "none" }).extract({ left, top, width: cropWidth, height: cropHeight }).toBuffer();
    }
    const info = await writeWebp(buffer, destination);
    infoByFile.set(filename, info);
    return publicPath(filename);
  }

  for (const reuse of overrides.reuse) {
    const source = products.find((product) => product.id === reuse.fromExternalId);
    const sourceUrl = source && typeof source.img === "string" ? source.img.trim() : "";
    const filePath = sourceUrl && byUrl[sourceUrl];
    if (!filePath) {
      console.warn(`Reuse missing source image for ${reuse.fromExternalId}`);
      continue;
    }
    assign(reuse, filePath, {
      kind: "sibling",
      fromExternalId: reuse.fromExternalId,
      slugs: reuse.slugs || [],
      externalIds: reuse.externalIds || [],
      credit: reuse.credit || "",
      note: reuse.note || "",
    });
  }

  for (const source of overrides.sources) {
    let filePath = "";
    try {
      filePath = await materialiseSource(source);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Replacement source failed: ${source.sourceUrl} (${message})`);
      failures.push({ url: source.sourceUrl || "", error: message });
      continue;
    }
    assign(source, filePath, {
      kind: "sourced",
      sourceUrl: source.sourceUrl,
      slugs: source.slugs || [],
      externalIds: source.externalIds || [],
      credit: source.credit || "",
      note: source.note || "",
    });
  }

  let totalBytes = 0;
  let fileCount = 0;
  for (const name of fs.readdirSync(outDir)) {
    if (!name.endsWith(".webp")) continue;
    totalBytes += fs.statSync(path.join(outDir, name)).size;
    fileCount += 1;
  }

  const lowRes = [];
  for (const product of products) {
    const main = typeof product.img === "string" ? product.img.trim() : "";
    if (!main || !byUrl[main]) continue;
    const info = infoByFile.get(path.basename(byUrl[main]));
    if (!info) continue;
    const edge = Math.max(info.width, info.height);
    if (edge > 0 && edge < LOW_RES_EDGE) {
      lowRes.push({ externalId: product.id, name: product.name, edge, file: byUrl[main] });
    }
  }

  const unresolved = failures.filter((failure) => !byUrl[failure.url]);
  const manifest = {
    generatedAt: new Date().toISOString(),
    maxEdge: MAX_EDGE,
    quality: QUALITY,
    fileCount,
    totalBytes,
    byUrl,
    bySlug,
    byExternalId,
    replacements,
    promotions,
    lowRes,
    failures: unresolved,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  console.log(
    `Wrote ${fileCount} files (${(totalBytes / 1024 / 1024).toFixed(1)} MB), ${Object.keys(byUrl).length} URL mappings, ${unresolved.length} failures, ${promotions.length} low-res promotions`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
