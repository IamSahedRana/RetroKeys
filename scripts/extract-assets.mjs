import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import http from "node:http";

const ROOT = process.cwd();
const LEGACY_PRODUCT = path.join(ROOT, "legacy", "product.html");
const LEGACY_CHECKOUT = path.join(ROOT, "legacy", "checkout-details.html");
const OUT_DIR = path.join(ROOT, "public", "images");
const ASSETS_TS = path.join(ROOT, "src", "lib", "assets.ts");

function readFile(file) {
  return fs.readFileSync(file, "utf8");
}

function extractImages(html) {
  const results = [];
  const imgTagRe = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgTagRe.exec(html)) !== null) {
    const tag = m[0];
    const srcMatch = tag.match(/\bsrc="([^"]+)"/i);
    const altMatch = tag.match(/\balt="([^"]*)"/i);
    if (!srcMatch) continue;
    const src = srcMatch[1].trim();
    const alt = altMatch ? altMatch[1].trim() : "";
    results.push({ src, alt, index: m.index });
  }
  return results;
}

function shouldSkip(alt) {
  const a = alt.trim();
  if (a.endsWith("Thumbnail")) return true;
  if (a.endsWith("photo")) return true;
  // Skip customer review avatars etc, but keep UGC video thumbs (Customer video 1/2/3)
  if (/^Customer\b/i.test(a) && !/^Customer video\s+\d+$/i.test(a)) return true;
  return false;
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const request = client.get(
      url,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (asset-extractor)",
          Accept: "image/*,*/*;q=0.8",
        },
      },
      (res) => {
        // follow redirects
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const next = new URL(res.headers.location, url).toString();
          download(next, dest).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          fs.writeFileSync(dest, buf);
          resolve(buf.length);
        });
      },
    );
    request.on("error", reject);
    request.setTimeout(20000, () => {
      request.destroy(new Error("timeout"));
    });
  });
}

function extFromUrl(url) {
  // Googleusercontent URLs don't have extensions; default to jpg
  const m = url.match(/\.([a-zA-Z0-9]{3,4})(?:\?|$)/);
  if (m) {
    const ext = m[1].toLowerCase();
    if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)) return ext === "jpeg" ? "jpg" : ext;
  }
  return "jpg";
}


function assignNames(productImages, checkoutImages) {
  const byName = new Map(); // name -> {src, alt}
  const usedSrc = new Map(); // src -> name (first assigned)

  function add(name, src, alt) {
    if (!byName.has(name)) {
      byName.set(name, { src, alt });
      if (!usedSrc.has(src)) usedSrc.set(src, name);
    }
  }

  // Hero slides: first 10 images in product.html whose alt does not end with Thumbnail/photo and not Customer
  const heroCandidates = productImages.filter((img) => !shouldSkip(img.alt) && img.src.includes("lh3.googleusercontent.com"));
  // The hero slide images appear first in order (IMG 1-10)
  const heroSlides = heroCandidates.slice(0, 10);
  heroSlides.forEach((img, i) => {
    add(`hero-${String(i + 1).padStart(2, "0")}`, img.src, img.alt);
  });

  // Named images by alt/context
  for (const img of productImages) {
    if (!img.src.includes("lh3.googleusercontent.com")) continue;
    const alt = img.alt.trim();
    if (alt === "Long press to record") add("how-record", img.src, alt);
    if (alt === "Click to play audio") add("how-play", img.src, alt);
    if (alt === "Burgundy and baby-blue Retro Audio recorders studio view") add("design", img.src, alt);
    if (alt === "Burgundy and baby-blue cassette recorders studio view") add("gift", img.src, alt);
    if (alt === "Key chain, cassette, and retro recorder parts diagram") add("compact", img.src, alt);
    if (alt === "Key chain, cassette, and retro recorder parts") add("compact", img.src, alt);
    const ugcMatch = alt.match(/^Customer video\s+(\d+)$/i);
    if (ugcMatch) add(`ugc-thumb-${ugcMatch[1]}`, img.src, alt);
  }

  // checkout product thumb
  for (const img of checkoutImages) {
    if (!img.src.includes("lh3.googleusercontent.com")) continue;
    const alt = img.alt.trim();
    if (alt.toLowerCase() === "retro audio recorder" || alt.toLowerCase().includes("retro audio recorder")) {
      add("product-thumb", img.src, alt);
    }
  }

  return byName;
}

function generateAssetsTs(entries) {
  const lines = [];
  lines.push("export type Asset = {");
  lines.push("  src: string;");
  lines.push("  alt: string;");
  lines.push("};");
  lines.push("");
  lines.push("export const ASSETS = {");
  for (const [name, value] of entries) {
    const key = name.replace(/-([0-9])/g, (_, d) => d).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    // keep stable kebab-based keys also readable; prefer camelCase
    const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(name);
    lines.push(`  ${safeKey}: {`);
    lines.push(`    src: ${JSON.stringify(value.localPath)},`);
    lines.push(`    alt: ${JSON.stringify(value.alt)},`);
    lines.push("  } as const satisfies Asset,");
  }
  lines.push("} as const;");
  lines.push("");
  lines.push("export type AssetName = keyof typeof ASSETS;");
  lines.push("");
  return lines.join("\n");
}

async function main() {
  if (!fs.existsSync(LEGACY_PRODUCT)) {
    throw new Error(`Missing ${LEGACY_PRODUCT}`);
  }
  if (!fs.existsSync(LEGACY_CHECKOUT)) {
    throw new Error(`Missing ${LEGACY_CHECKOUT}`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const productImages = extractImages(readFile(LEGACY_PRODUCT));
  const checkoutImages = extractImages(readFile(LEGACY_CHECKOUT));

  const named = assignNames(productImages, checkoutImages);

  // Also build a dedup download plan by src
  const srcToLocal = new Map();
  const results = [];

  for (const [name, { src, alt }] of named.entries()) {
    if (srcToLocal.has(src)) {
      const existing = srcToLocal.get(src);
      results.push({ name, src, alt, localPath: existing.localPath, status: "reused", detail: `same as ${existing.name}` });
      continue;
    }
    const ext = extFromUrl(src);
    const fileName = `${name}.${ext}`;
    const dest = path.join(OUT_DIR, fileName);
    const localPath = `/images/${fileName}`;
    try {
      const bytes = await download(src, dest);
      srcToLocal.set(src, { name, localPath });
      results.push({ name, src, alt, localPath, status: "ok", detail: `${bytes} bytes` });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // Keep the local path reference anyway so assets.ts is stable; file may be missing.
      srcToLocal.set(src, { name, localPath });
      results.push({ name, src, alt, localPath, status: "failed", detail: message });
    }
  }

  // Generate assets.ts
  const entries = results.map((r) => [r.name, { localPath: r.localPath, alt: r.alt }]);
  fs.mkdirSync(path.dirname(ASSETS_TS), { recursive: true });
  fs.writeFileSync(ASSETS_TS, generateAssetsTs(entries), "utf8");

  // Print table
  const rows = results.map((r) => ({
    name: r.name,
    status: r.status,
    file: r.localPath,
    detail: r.detail,
  }));
  console.table(rows);

  const failed = results.filter((r) => r.status === "failed");
  console.log(`\nTotal: ${results.length}, OK/Reused: ${results.length - failed.length}, Failed: ${failed.length}`);
  if (failed.length > 0) {
    console.log("Failed:");
    for (const f of failed) console.log(`- ${f.name}: ${f.detail}`);
    process.exitCode = 0; // do not crash on failed download per instructions
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
