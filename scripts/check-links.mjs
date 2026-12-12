#!/usr/bin/env node

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

const EXTRA_PATHS = [
  "/",
  "/checkout",
  "/track",
  "/policies/privacy-policy",
  "/order/RK-0000",
  "/order/RK-0000/pay",
  "/review/RK-0000",
  "/anything-fake",
];

const visitedPages = new Set();
const pageQueue = [];
const fetched = new Map(); // url -> { status, contentType, body }
const failures = [];
const anchorChecks = []; // { page, href, id }

function normalizeUrl(urlStr) {
  const u = new URL(urlStr);
  u.hash = "";
  if (u.pathname.length > 1 && u.pathname.endsWith("/")) {
    u.pathname = u.pathname.slice(0, -1);
  }
  return u.toString();
}

function isInternal(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.origin === new URL(BASE_URL).origin;
  } catch {
    return false;
  }
}

function enqueue(pathOrUrl, from = "(seed)") {
  try {
    const abs = new URL(pathOrUrl, BASE_URL).toString();
    if (!isInternal(abs)) return;
    const norm = normalizeUrl(abs);
    if (visitedPages.has(norm)) return;
    visitedPages.add(norm);
    pageQueue.push({ url: norm, from });
  } catch {
    // ignore bad URL
  }
}

async function fetchUrl(url) {
  if (fetched.has(url)) return fetched.get(url);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "retrokeys-link-check/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    const contentType = res.headers.get("content-type") || "";
    let body = "";
    if (contentType.includes("text/html")) {
      body = await res.text();
    } else {
      // drain small responses; ignore bodies for non-html
      try { await res.arrayBuffer(); } catch {}
    }
    const record = { status: res.status, contentType, body, finalUrl: res.url };
    fetched.set(url, record);
    return record;
  } catch (err) {
    const record = { status: 0, contentType: "", body: "", error: String(err && err.message || err), finalUrl: url };
    fetched.set(url, record);
    return record;
  }
}

function extractHrefs(html) {
  const hrefs = [];
  const re = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = (m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (href) hrefs.push(href);
  }
  return hrefs;
}

function extractIds(html) {
  const ids = new Set();
  const re = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(html))) {
    const id = (m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (id) ids.add(id);
  }
  return ids;
}

function shouldCrawl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.origin !== new URL(BASE_URL).origin) return false;
    if (u.pathname.startsWith("/api/")) return false;
    if (u.pathname.startsWith("/_next/")) return false;
    if (/\.(png|jpg|jpeg|gif|webp|avif|svg|ico|mp4|webm|mov|m4v|mp3|wav|ogg|pdf|txt|xml|woff2?|ttf|otf|map|css|js)$/i.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

async function checkPage(pageUrl, from) {
  const res = await fetchUrl(pageUrl);
  if (res.status >= 500) {
    failures.push(`[5xx] ${pageUrl} -> ${res.status} (from ${from})`);
  } else if (res.status === 0) {
    failures.push(`[ERR] ${pageUrl} -> ${res.error} (from ${from})`);
  }

  if (!res.body || !res.contentType.includes("text/html")) return;

  const ids = extractIds(res.body);
  const hrefs = extractHrefs(res.body);

  for (const href of hrefs) {
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:") || href.startsWith("data:")) continue;

    let abs;
    try {
      abs = new URL(href, pageUrl);
    } catch {
      continue;
    }
    if (!isInternal(abs.toString())) continue;

    // anchor check
    if (abs.hash && (abs.pathname === new URL(pageUrl).pathname)) {
      const id = decodeURIComponent(abs.hash.slice(1));
      if (id) {
        anchorChecks.push({ page: pageUrl, href, id, ids });
      }
    }

    // ignore pure hash-only handled above
    const absNoHash = normalizeUrl(abs.toString());
    if (shouldCrawl(absNoHash)) {
      // fetch the target (even if not crawled as page) to detect missing route
      const targetRes = await fetchUrl(absNoHash);
      if (targetRes.status >= 500) {
        failures.push(`[5xx] ${absNoHash} -> ${targetRes.status} (linked from ${pageUrl} as ${href})`);
      } else if (targetRes.status === 0) {
        failures.push(`[ERR] ${absNoHash} -> ${targetRes.error} (linked from ${pageUrl} as ${href})`);
      } else if (targetRes.status === 404) {
        // 404 is allowed for fake-id pages only when that is the expected route behavior,
        // but missing real routes linked from pages are failures.
        // Mark as missing route; caller/context will decide. We report all linked 404s.
        failures.push(`[404] ${absNoHash} -> 404 (linked from ${pageUrl} as ${href})`);
      }

      // Crawl HTML pages discovered from /
      if (targetRes.contentType.includes("text/html") && !visitedPages.has(absNoHash)) {
        // Only auto-crawl pages discovered during crawl (seeded queue handles extras)
        // but avoid exploding on dynamic fake ids.
        const p = new URL(absNoHash).pathname;
        const looksDynamic = /^\/order\/[^/]+(\/pay)?$/.test(p) || /^\/review\/[^/]+$/.test(p) || /^\/policies\/[^/]+$/.test(p);
        if (!looksDynamic) {
          visitedPages.add(absNoHash);
          pageQueue.push({ url: absNoHash, from: pageUrl });
        }
      }
    }
  }
}

async function main() {
  console.log(`Checking links against ${BASE_URL}`);

  // seed
  for (const p of EXTRA_PATHS) enqueue(p, "(seed)");
  // also crawl root
  enqueue("/", "(seed)");

  // crawl queue
  while (pageQueue.length > 0) {
    const { url, from } = pageQueue.shift();
    await checkPage(url, from);
  }

  // anchor checks (only for pages we have bodies for)
  for (const ac of anchorChecks) {
    if (!ac.ids.has(ac.id)) {
      failures.push(`[anchor] ${ac.page} links to ${ac.href} but no element with id="${ac.id}" found`);
    }
  }

  // explicit fake-id / bad route assertions
  const mustNot500 = ["/order/RK-0000", "/order/RK-0000/pay", "/review/RK-0000", "/anything-fake"];
  for (const p of mustNot500) {
    const rec = await fetchUrl(normalizeUrl(new URL(p, BASE_URL).toString()));
    if (rec.status >= 500 || rec.status === 0) {
      failures.push(`[fake-id] ${p} must render friendly 200/404, got ${rec.status || rec.error}`);
    } else if (rec.status !== 200 && rec.status !== 404) {
      failures.push(`[fake-id] ${p} expected 200 or 404, got ${rec.status}`);
    } else {
      console.log(`[ok] ${p} -> ${rec.status}`);
    }
  }

  // report
  const uniqueFailures = [...new Set(failures)];
  if (uniqueFailures.length === 0) {
    console.log(`OK: checked ${fetched.size} URLs, no 5xx/missing-route/anchor issues found.`);
    process.exit(0);
  }

  console.error(`Found ${uniqueFailures.length} issue(s):`);
  for (const f of uniqueFailures) console.error(`- ${f}`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
