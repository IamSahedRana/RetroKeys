import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logEvents } from "@/lib/sheets";

const ALLOWED_EVENTS = [
  "page_view",
  "scroll_25",
  "scroll_50",
  "scroll_75",
  "scroll_100",
  "gallery_swipe",
  "video_play",
  "faq_open",
  "review_scroll",
  "order_now_click",
  "whatsapp_click",
  "checkout_view",
  "field_error",
  "checkout_submit",
  "order_created",
  "payment_view",
  "copy_bkash_number",
  "copy_order_id",
  "app_switch_return",
  "trx_submit",
  "trx_resubmit",
  "payment_abandon",
] as const;

const eventNameSchema = z.enum(ALLOWED_EVENTS);
const metaSchema = z.record(z.string().max(40), z.union([z.string().max(120), z.number(), z.boolean(), z.null()]));

const eventSchema = z.object({
  timestamp: z.string().max(64),
  session_id: z.string().max(120).optional().default(""),
  anon_id: z.string().max(120).optional().default(""),
  event: eventNameSchema,
  variant_id: z.string().max(120).optional().default(""),
  src: z.string().max(120).optional().default(""),
  video_id: z.string().max(120).optional().default(""),
  device: z.enum(["mobile", "desktop"]).optional().default("desktop"),
  in_app_browser: z.enum(["tiktok", "instagram", "facebook", "none"]).optional().default("none"),
  meta: metaSchema.optional().default({}),
});

const bodySchema = z.object({
  events: z.array(eventSchema).max(50),
});

const PII_KEY_RE = /(name|phone|mobile|address|email|trx|bkash|note|district|area)/i;
const BOT_RE = /(bot|spider|crawl|slurp|headless|lighthouse|pingdom|preview|facebookexternalhit)/i;

function isBot(req: NextRequest): boolean {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (!ua) return false;
    return BOT_RE.test(ua);
  } catch {
    return false;
  }
}

function metaByteSize(value: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(value ?? {})).length;
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
}

function sanitizeMeta(meta: Record<string, string | number | boolean | null>) {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (PII_KEY_RE.test(key)) continue;
    out[key] = typeof value === "string" ? value.slice(0, 120) : value;
    if (Object.keys(out).length >= 10) break;
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    if (isBot(req)) {
      return new NextResponse(null, { status: 204 });
    }

    let json: unknown;
    try {
      const raw = await req.text();
      if (raw.length > 50_000) {
        return new NextResponse(null, { status: 204 });
      }
      json = JSON.parse(raw);
    } catch {
      return new NextResponse(null, { status: 204 });
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return new NextResponse(null, { status: 204 });
    }

    const events = parsed.data.events
      .filter((e) => metaByteSize(e.meta) <= 1024)
      .map((e) => ({
        timestamp: e.timestamp,
        session_id: e.session_id,
        anon_id: e.anon_id,
        event: e.event,
        variant_id: e.variant_id,
        src: e.src,
        video_id: e.video_id,
        device: e.device,
        in_app_browser: e.in_app_browser === "none" ? false : true,
        meta: sanitizeMeta(e.meta),
      }))
      .slice(0, 50);

    if (events.length === 0) {
      return new NextResponse(null, { status: 204 });
    }

    after(async () => {
      try {
        await logEvents({ events });
      } catch {
        // swallow all errors
      }
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
