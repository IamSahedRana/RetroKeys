import "server-only";

import { unstable_cache } from "next/cache";
import { z } from "zod";
import { SheetsError, type SheetsErrorCode } from "@/lib/errors";
import {
  configRecordSchema,
  createOrderResultSchema,
  experimentsSchema,
  getOrderResponseSchema,
  logEventsResultSchema,
  resubmitTrxResultSchema,
  reviewsResponseSchema,
  submitPaymentResultSchema,
  submitReviewResultSchema,
  type ConfigRecord,
  type CreateOrderResult,
  type Experiment,
  type GetOrderResponse,
  type ReviewsResponse,
} from "@/lib/types";

const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL;
const APPS_SCRIPT_SECRET = process.env.APPS_SCRIPT_SECRET;
const REQUEST_TIMEOUT_MS = 8000;

const READ_ACTIONS = new Set(["getConfig", "getExperiments", "getReviews", "getOrder"]);

type CacheKey = "config" | "experiments" | "reviews";
const lastGood: Partial<Record<CacheKey, unknown>> = {};

function getLastGood<T>(key: CacheKey): T | null {
  return (lastGood[key] as T | undefined) ?? null;
}

function setLastGood<T>(key: CacheKey, value: T): void {
  lastGood[key] = value;
}

const successEnvelopeSchema = z.object({
  ok: z.literal(true),
  data: z.unknown(),
});

const errorEnvelopeSchema = z.object({
  ok: z.literal(false),
  error: z.string(),
  message: z.string().optional(),
});

type SheetsSuccess = z.infer<typeof successEnvelopeSchema>;
type SheetsErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

function getEnv(name: "APPS_SCRIPT_URL" | "APPS_SCRIPT_SECRET"): string {
  const value = name === "APPS_SCRIPT_URL" ? APPS_SCRIPT_URL : APPS_SCRIPT_SECRET;
  if (!value) {
    throw new SheetsError("INTERNAL", "Missing Apps Script configuration.");
  }
  return value;
}

function parseEnvelope(payload: unknown): SheetsSuccess {
  const success = successEnvelopeSchema.safeParse(payload);
  if (success.success) {
    return success.data;
  }

  const failure = errorEnvelopeSchema.safeParse(payload);
  if (failure.success) {
    const err = failure.data as SheetsErrorEnvelope;
    throw new SheetsError((err.error as SheetsErrorCode) ?? "UNKNOWN", err.message);
  }

  throw new SheetsError("INTERNAL", "Invalid response from Apps Script.");
}

async function postToAppsScript(action: string, data: Record<string, unknown>): Promise<unknown> {
  const url = getEnv("APPS_SCRIPT_URL");
  const secret = getEnv("APPS_SCRIPT_SECRET");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ secret, action, data }),
      signal: controller.signal,
      cache: "no-store",
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new SheetsError("INTERNAL", "Invalid JSON from Apps Script.", response.status);
    }

    return parseEnvelope(payload).data;
  } catch (error) {
    if (error instanceof SheetsError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new SheetsError("NETWORK_ERROR", "Apps Script request timed out.");
    }
    throw new SheetsError("NETWORK_ERROR", "Could not reach Apps Script.");
  } finally {
    clearTimeout(timeout);
  }
}

async function callSheets<T>(
  action: string,
  data: Record<string, unknown>,
  schema: z.ZodType<T>,
): Promise<T> {
  const isRead = READ_ACTIONS.has(action);
  let lastError: unknown;

  for (let attempt = 0; attempt < (isRead ? 2 : 1); attempt += 1) {
    try {
      const raw = await postToAppsScript(action, data);
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        throw new SheetsError("INTERNAL", "Apps Script response did not match the expected shape.");
      }
      return parsed.data;
    } catch (error) {
      lastError = error;
      const shouldRetry =
        isRead &&
        attempt === 0 &&
        error instanceof SheetsError &&
        error.code === "NETWORK_ERROR";
      if (!shouldRetry) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new SheetsError("INTERNAL");
}

async function fetchConfig(): Promise<ConfigRecord> {
  try {
    const data = await callSheets("getConfig", {}, configRecordSchema);
    setLastGood("config", data);
    return data;
  } catch (error) {
    const cached = getLastGood<ConfigRecord>("config");
    if (cached) return cached;
    throw error;
  }
}

async function fetchExperiments(): Promise<Experiment[]> {
  try {
    const data = await callSheets("getExperiments", {}, experimentsSchema);
    setLastGood("experiments", data);
    return data;
  } catch (error) {
    const cached = getLastGood<Experiment[]>("experiments");
    if (cached) return cached;
    throw error;
  }
}

async function fetchReviews(): Promise<ReviewsResponse> {
  try {
    const data = await callSheets("getReviews", {}, reviewsResponseSchema);
    setLastGood("reviews", data);
    return data;
  } catch (error) {
    const cached = getLastGood<ReviewsResponse>("reviews");
    if (cached) return cached;
    throw error;
  }
}

export const getConfig = unstable_cache(fetchConfig, ["sheets-getConfig"], {
  revalidate: 60,
  tags: ["sheets", "config"],
});

export const getExperiments = unstable_cache(fetchExperiments, ["sheets-getExperiments"], {
  revalidate: 60,
  tags: ["sheets", "experiments"],
});

export const getReviews = unstable_cache(fetchReviews, ["sheets-getReviews"], {
  revalidate: 60,
  tags: ["sheets", "reviews"],
});

export async function getOrder(input: { order_id: string; phone: string }): Promise<GetOrderResponse> {
  return callSheets("getOrder", input, getOrderResponseSchema);
}

export async function createOrder(input: {
  name: string;
  phone: string;
  district: string;
  area: string;
  address: string;
  note: string;
  qty: number;
  price_charged: number;
  variant_id: string;
  src: string;
  video_id: string;
  session_id: string;
  client_token: string;
}): Promise<CreateOrderResult> {
  return callSheets("createOrder", input, createOrderResultSchema);
}

export async function submitPayment(input: {
  order_id: string;
  phone: string;
  payer_number: string;
  trx_id: string;
}): Promise<z.infer<typeof submitPaymentResultSchema>> {
  return callSheets("submitPayment", input, submitPaymentResultSchema);
}

export async function resubmitTrx(input: {
  order_id: string;
  phone: string;
  trx_id: string;
  payer_number?: string;
}): Promise<z.infer<typeof resubmitTrxResultSchema>> {
  return callSheets("resubmitTrx", input, resubmitTrxResultSchema);
}

export async function submitReview(input: {
  order_id: string;
  phone: string;
  rating: number;
  text: string;
  photo_url?: string;
}): Promise<z.infer<typeof submitReviewResultSchema>> {
  return callSheets("submitReview", input, submitReviewResultSchema);
}

export async function logEvents(input: {
  events: Array<{
    timestamp: string;
    session_id: string;
    anon_id: string;
    event: string;
    variant_id: string;
    src: string;
    video_id: string;
    device: string;
    in_app_browser: boolean;
    meta: Record<string, unknown>;
  }>;
}): Promise<z.infer<typeof logEventsResultSchema>> {
  return callSheets("logEvents", input, logEventsResultSchema);
}
