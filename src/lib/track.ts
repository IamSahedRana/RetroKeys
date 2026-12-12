export type TrackMeta = Record<string, string | number | boolean | null>;

type TrackEventName =
  | "page_view"
  | "scroll_25"
  | "scroll_50"
  | "scroll_75"
  | "scroll_100"
  | "gallery_swipe"
  | "video_play"
  | "faq_open"
  | "review_scroll"
  | "order_now_click"
  | "whatsapp_click"
  | "checkout_view"
  | "field_error"
  | "checkout_submit"
  | "order_created"
  | "payment_view"
  | "copy_bkash_number"
  | "copy_order_id"
  | "app_switch_return"
  | "trx_submit"
  | "trx_resubmit"
  | "payment_abandon";

type QueuedEvent = {
  timestamp: string;
  session_id: string;
  anon_id: string;
  event: TrackEventName;
  variant_id: string;
  src: string;
  video_id: string;
  device: "mobile" | "desktop";
  in_app_browser: "tiktok" | "instagram" | "facebook" | "none";
  meta: TrackMeta;
};

const MAX_BATCH = 20;
const MAX_QUEUE = 200;
const FLUSH_MS = 3000;
const ENDPOINT = "/api/events";

let queue: QueuedEvent[] = [];
let flushTimer: number | null = null;
let listenersBound = false;
let lastScrollBucket = 0;

function safeWindow(): Window | null {
  try {
    if (typeof window === "undefined") return null;
    return window;
  } catch {
    return null;
  }
}

function readCookie(name: string): string {
  try {
    const w = safeWindow();
    if (!w) return "";
    const parts = w.document.cookie ? w.document.cookie.split(";") : [];
    for (const part of parts) {
      const [k, ...rest] = part.trim().split("=");
      if (k === name) return decodeURIComponent(rest.join("=") || "");
    }
    return "";
  } catch {
    return "";
  }
}

function readAttr(): { src: string; v: string } {
  try {
    const raw = readCookie("rk_attr");
    if (!raw) return { src: "", v: "" };
    const parsed = JSON.parse(raw) as { src?: unknown; v?: unknown };
    return {
      src: typeof parsed.src === "string" ? parsed.src.slice(0, 120) : "",
      v: typeof parsed.v === "string" ? parsed.v.slice(0, 120) : "",
    };
  } catch {
    return { src: "", v: "" };
  }
}

function getSessionId(): string {
  try {
    const w = safeWindow();
    if (!w) return "";
    const key = "rk_sid";
    const existing = w.sessionStorage.getItem(key);
    if (existing) return existing.slice(0, 120);
    const id =
      typeof w.crypto !== "undefined" && typeof w.crypto.randomUUID === "function"
        ? w.crypto.randomUUID()
        : `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    w.sessionStorage.setItem(key, id);
    return id;
  } catch {
    return "";
  }
}

function getDevice(): "mobile" | "desktop" {
  try {
    const w = safeWindow();
    if (!w) return "desktop";
    const ua = w.navigator.userAgent || "";
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ? "mobile" : "desktop";
  } catch {
    return "desktop";
  }
}

function getInAppBrowser(): "tiktok" | "instagram" | "facebook" | "none" {
  try {
    const w = safeWindow();
    if (!w) return "none";
    const ua = (w.navigator.userAgent || "").toLowerCase();
    if (ua.includes("tiktok") || ua.includes("musical_ly") || ua.includes("bytedance")) return "tiktok";
    if (ua.includes("instagram")) return "instagram";
    if (ua.includes("fban") || ua.includes("fbav") || ua.includes("facebook")) return "facebook";
    return "none";
  } catch {
    return "none";
  }
}

function sanitizeMeta(meta?: TrackMeta): TrackMeta {
  try {
    if (!meta || typeof meta !== "object") return {};
    const out: TrackMeta = {};
    for (const [key, value] of Object.entries(meta)) {
      if (!key) continue;
      const safeKey = key.slice(0, 40);
      if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        out[safeKey] = typeof value === "string" ? value.slice(0, 120) : value;
      }
      if (Object.keys(out).length >= 10) break;
    }
    return out;
  } catch {
    return {};
  }
}

function currentPayloadBase() {
  const attr = readAttr();
  return {
    session_id: getSessionId(),
    anon_id: readCookie("rk_aid").slice(0, 120),
    variant_id: attr.v || "",
    src: attr.src || readCookie("rk_src").slice(0, 120),
    video_id: readCookie("rk_vid").slice(0, 120),
    device: getDevice(),
    in_app_browser: getInAppBrowser(),
  };
}

function ensureListeners() {
  try {
    const w = safeWindow();
    if (!w || listenersBound) return;
    listenersBound = true;

    const onFlush = () => {
      void flush(true);
    };

    w.addEventListener("pagehide", onFlush);
    w.addEventListener("visibilitychange", () => {
      try {
        if (w.document.visibilityState === "hidden") onFlush();
      } catch {
        // ignore
      }
    });

    flushTimer = w.setInterval(() => {
      void flush(false);
    }, FLUSH_MS);
  } catch {
    // ignore
  }
}

function enqueue(event: QueuedEvent) {
  try {
    if (queue.length >= MAX_QUEUE) {
      queue = queue.slice(queue.length - MAX_QUEUE + 1);
    }
    queue.push(event);
  } catch {
    // ignore
  }
}

export function track(event: TrackEventName, meta?: TrackMeta): void {
  try {
    const w = safeWindow();
    if (!w) return;
    ensureListeners();
    const base = currentPayloadBase();
    enqueue({
      timestamp: new Date().toISOString(),
      ...base,
      event,
      meta: sanitizeMeta(meta),
    });
  } catch {
    // never throw
  }
}

export function trackScrollDepth(): void {
  try {
    const w = safeWindow();
    if (!w) return;
    const doc = w.document.documentElement;
    const scrollTop = w.scrollY || doc.scrollTop || 0;
    const height = Math.max(doc.scrollHeight - w.innerHeight, 1);
    const pct = Math.min(100, Math.max(0, Math.round((scrollTop / height) * 100)));
    const buckets = [25, 50, 75, 100] as const;
    for (const bucket of buckets) {
      if (pct >= bucket && lastScrollBucket < bucket) {
        lastScrollBucket = bucket;
        track((`scroll_${bucket}`) as TrackEventName, { percent: bucket });
      }
    }
  } catch {
    // ignore
  }
}

export function flush(useBeacon = false): void {
  try {
    const w = safeWindow();
    if (!w || queue.length === 0) return;

    const batch = queue.slice(0, MAX_BATCH);
    queue = queue.slice(batch.length);
    const body = JSON.stringify({ events: batch });

    if (useBeacon && typeof w.navigator.sendBeacon === "function") {
      try {
        const blob = new Blob([body], { type: "application/json" });
        const ok = w.navigator.sendBeacon(ENDPOINT, blob);
        if (ok) return;
      } catch {
        // fall back to fetch
      }
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 4000) : null;
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      cache: "no-store",
      credentials: "same-origin",
      signal: controller?.signal,
    })
      .catch(() => {
        // swallow
      })
      .finally(() => {
        if (timeout) clearTimeout(timeout);
      });
  } catch {
    // never throw
  }
}

export function __resetTrackForTests() {
  queue = [];
  lastScrollBucket = 0;
  if (flushTimer !== null) {
    window.clearInterval(flushTimer);
    flushTimer = null;
  }
  listenersBound = false;
}
