import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStoreConfig } from "@/lib/config";
import { createOrder, getOrder, resubmitTrx, submitPayment, submitReview } from "@/lib/sheets";
import { getVariantContent } from "@/lib/variant";
import { getOrderAccess, setOrderCookie } from "@/lib/auth";
import { SheetsError, getFriendlyErrorMessage } from "@/lib/errors";
import { getPriceForQty, MAX_QTY, normalizeQty } from "@/lib/pricing";
import {
  bdPhoneSchema,
  isValidOrderId,
  lookupBodySchema,
  nameSchema,
  noteSchema,
  normalizeOrderId,
  orderIdSchema,
  reviewPhotoUrlSchema,
  trxIdSchema,
} from "@/lib/validators";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 8;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  existing.count += 1;
  return existing.count <= RATE_LIMIT_MAX;
}

function statusForCode(code: string): number {
  switch (code) {
    case "BAD_REQUEST":
    case "INVALID_PHONE":
    case "INVALID_TRX":
      return 400;
    case "UNAUTHORIZED":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "TRX_IN_USE":
    case "ALREADY_SUBMITTED":
    case "ALREADY_REVIEWED":
    case "BAD_STATE":
      return 409;
    case "TOO_MANY_PENDING":
      return 429;
    case "BUSY":
    case "NETWORK_ERROR":
    case "INTERNAL":
    case "UNKNOWN":
    default:
      return 503;
  }
}

function errorResponse(code: string, message?: string, status?: number) {
  return NextResponse.json(
    { ok: false, code, message: message ?? getFriendlyErrorMessage(code) },
    { status: status ?? statusForCode(code) },
  );
}

function okResponse(data: unknown, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

const createRequestSchema = z.object({
  intent: z.literal("create"),
  name: nameSchema,
  phone: bdPhoneSchema,
  district: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  address: z.string().trim().min(8).max(300),
  note: noteSchema,
  client_token: z.string().trim().min(8).max(120),
  // qty is accepted from client but price is always recomputed server-side.
  qty: z.number().int().min(1).max(MAX_QTY).optional(),
  price_charged: z.number().positive().max(100000).optional(),
  variant_id: z.string().max(120).optional(),
  src: z.string().max(120).optional(),
  video_id: z.string().max(120).optional(),
  session_id: z.string().max(120).optional(),
  website: z.string().max(200).optional(), // honeypot
});

const submitTrxRequestSchema = z.object({
  intent: z.literal("submit_trx"),
  order_id: orderIdSchema,
  payer_number: bdPhoneSchema,
  trx_id: trxIdSchema,
  // phone may be sent by old clients but is never trusted
  phone: z.string().max(30).optional(),
});

const resubmitTrxRequestSchema = z.object({
  intent: z.literal("resubmit_trx"),
  order_id: orderIdSchema,
  trx_id: trxIdSchema,
  payer_number: bdPhoneSchema.optional(),
  phone: z.string().max(30).optional(),
});

const reviewRequestSchema = z.object({
  intent: z.literal("review"),
  order_id: orderIdSchema,
  rating: z.number().int().min(1).max(5),
  text: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(600, "Please keep your review under 600 characters."),
  photo_url: reviewPhotoUrlSchema.optional(),
  phone: z.string().max(30).optional(),
  website: z.string().max(200).optional(), // honeypot
});

const lookupRequestSchema = lookupBodySchema;

const requestSchema = z.discriminatedUnion("intent", [
  createRequestSchema,
  submitTrxRequestSchema,
  resubmitTrxRequestSchema,
  lookupRequestSchema,
  reviewRequestSchema,
]);

async function requireCookiePhone(orderId: string) {
  const access = await getOrderAccess(orderId);
  if (!access?.phone) {
    return null;
  }
  return access.phone;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 20_000) {
      return errorResponse("BAD_REQUEST", "Request too large.", 400);
    }
    body = JSON.parse(raw);
  } catch {
    return errorResponse("BAD_REQUEST", "Invalid request body.", 400);
  }

  // Honeypot check before schema parsing.
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (record.intent === "create" || record.intent === "review") {
      const hp = record.website;
      if (typeof hp === "string" && hp.trim().length > 0) {
        return errorResponse("BAD_REQUEST", "Invalid request.", 400);
      }
    }
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return errorResponse("BAD_REQUEST", first?.message || "Please check your information.", 400);
  }

  const data = parsed.data;

  try {
    switch (data.intent) {
      case "create": {
        const ip = getClientIp(req);
        if (!checkRateLimit(ip)) {
          return errorResponse("TOO_MANY_PENDING", "Too many attempts. Please wait a moment and try again.", 429);
        }

        const config = await getStoreConfig();
        const variant = await getVariantContent(req.cookies, config);

        const src = req.cookies.get("rk_src")?.value?.trim().slice(0, 120) || "";
        const videoId = req.cookies.get("rk_vid")?.value?.trim().slice(0, 120) || "";
        const sessionId = req.cookies.get("rk_sid")?.value?.trim().slice(0, 120) || "";

        const qty = normalizeQty(data.qty ?? 1);
        const priceCharged = getPriceForQty(qty);

        const result = await createOrder({
          name: data.name,
          phone: data.phone,
          district: data.district,
          area: data.area,
          address: data.address,
          note: data.note || "",
          qty,
          price_charged: priceCharged,
          variant_id: variant.variantId,
          src,
          video_id: videoId,
          session_id: sessionId,
          client_token: data.client_token,
        });

        if (!result.order_id || !isValidOrderId(normalizeOrderId(result.order_id))) {
          throw new SheetsError("INTERNAL", "Invalid order response.");
        }

        await setOrderCookie(result.order_id, data.phone);
        return okResponse({ order_id: result.order_id, created_at: result.created_at, duplicate: result.duplicate ?? false });
      }

      case "submit_trx": {
        const phone = await requireCookiePhone(data.order_id);
        if (!phone) {
          return errorResponse("UNAUTHORIZED", "Please open your order from this device or use order lookup.", 401);
        }
        const result = await submitPayment({
          order_id: data.order_id,
          phone,
          payer_number: data.payer_number,
          trx_id: data.trx_id,
        });
        return okResponse(result);
      }

      case "resubmit_trx": {
        const phone = await requireCookiePhone(data.order_id);
        if (!phone) {
          return errorResponse("UNAUTHORIZED", "Please open your order from this device or use order lookup.", 401);
        }
        const result = await resubmitTrx({
          order_id: data.order_id,
          phone,
          trx_id: data.trx_id,
          ...(data.payer_number ? { payer_number: data.payer_number } : {}),
        });
        return okResponse(result);
      }

      case "lookup": {
        const result = await getOrder({ order_id: data.order_id, phone: data.phone });
        await setOrderCookie(data.order_id, data.phone);
        return okResponse(result);
      }

      case "review": {
        const phone = await requireCookiePhone(data.order_id);
        if (!phone) {
          return errorResponse("UNAUTHORIZED", "Please open your order from this device or use order lookup.", 401);
        }
        const result = await submitReview({
          order_id: data.order_id,
          phone,
          rating: data.rating,
          text: data.text,
          ...(data.photo_url ? { photo_url: data.photo_url } : {}),
        });
        return okResponse(result);
      }

      default:
        return errorResponse("BAD_REQUEST", "Unsupported action.", 400);
    }
  } catch (error) {
    if (error instanceof SheetsError) {
      return errorResponse(error.code, error.message, statusForCode(error.code));
    }
    console.error("[api/orders] unexpected error", error);
    return errorResponse("INTERNAL", getFriendlyErrorMessage("INTERNAL"), 503);
  }
}
