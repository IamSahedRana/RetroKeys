import { z } from "zod";

export const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;
export const TRX_ID_REGEX = /^[A-Z0-9]{10}$/;
export const ORDER_ID_REGEX = /^RK-\d{4,}$/i;

export function normalizeBdPhone(input: string): string {
  const digits = input.replace(/[\s-]/g, "").trim();
  if (digits.startsWith("+880")) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith("880")) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function isValidBdPhone(input: string): boolean {
  return BD_MOBILE_REGEX.test(normalizeBdPhone(input));
}

export function normalizeTrxId(input: string): string {
  return input.trim().toUpperCase();
}

export function isValidTrxId(input: string): boolean {
  return TRX_ID_REGEX.test(normalizeTrxId(input));
}

export function normalizeOrderId(input: string): string {
  return input.trim().toUpperCase();
}

export function isValidOrderId(input: string): boolean {
  return ORDER_ID_REGEX.test(normalizeOrderId(input));
}

export const bdPhoneSchema = z
  .string()
  .trim()
  .max(20, "Enter a valid 11-digit Bangladesh mobile number.")
  .transform(normalizeBdPhone)
  .refine((value) => BD_MOBILE_REGEX.test(value), {
    message: "Enter a valid 11-digit Bangladesh mobile number.",
  });

export const trxIdSchema = z
  .string()
  .trim()
  .max(10, "Enter a valid bKash TrxID (10 characters, A-Z and 0-9).")
  .transform(normalizeTrxId)
  .refine((value) => TRX_ID_REGEX.test(value), {
    message: "Enter a valid bKash TrxID (10 characters, A-Z and 0-9).",
  });

export const orderIdSchema = z
  .string()
  .trim()
  .max(20, "Enter a valid order ID (for example: RK-1234).")
  .transform(normalizeOrderId)
  .refine((value) => ORDER_ID_REGEX.test(value), {
    message: "Enter a valid order ID (for example: RK-1234).",
  });

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name is required.")
  .max(80, "Name is too long.");

export const districtSchema = z.string().trim().min(2, "District is required.").max(60);
export const areaSchema = z.string().trim().min(2, "Area / Thana is required.").max(80);
export const addressSchema = z
  .string()
  .trim()
  .min(8, "Please enter a full address.")
  .max(300, "Address is too long.");
export const noteSchema = z.string().trim().max(300).optional().default("");

export const createOrderBodySchema = z.object({
  intent: z.literal("create"),
  name: nameSchema,
  phone: bdPhoneSchema,
  district: districtSchema,
  area: areaSchema,
  address: addressSchema,
  note: noteSchema,
  qty: z.number().int().min(1).max(3).default(1),
  price_charged: z.number().positive(),
  variant_id: z.string().trim().max(120).optional().default(""),
  src: z.string().trim().max(120).optional().default(""),
  video_id: z.string().trim().max(120).optional().default(""),
  session_id: z.string().trim().max(120).optional().default(""),
  client_token: z.string().trim().min(8).max(120),
});

export const submitTrxBodySchema = z.object({
  intent: z.literal("submit_trx"),
  order_id: orderIdSchema,
  phone: bdPhoneSchema,
  payer_number: bdPhoneSchema,
  trx_id: trxIdSchema,
});

export const resubmitTrxBodySchema = z.object({
  intent: z.literal("resubmit_trx"),
  order_id: orderIdSchema,
  phone: bdPhoneSchema,
  trx_id: trxIdSchema,
  payer_number: bdPhoneSchema.optional(),
});

export const lookupBodySchema = z.object({
  intent: z.literal("lookup"),
  order_id: orderIdSchema,
  phone: bdPhoneSchema,
});

export const reviewPhotoUrlSchema = z
  .string()
  .trim()
  .max(500, "Image link is too long.")
  .refine((value) => value === "" || /^https:\/\/[^\s]+$/i.test(value), {
    message: "Enter a valid https image link.",
  });

export const reviewBodySchema = z.object({
  intent: z.literal("review"),
  order_id: orderIdSchema,
  phone: bdPhoneSchema,
  rating: z.number().int().min(1).max(5),
  text: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(600, "Please keep your review under 600 characters."),
  photo_url: reviewPhotoUrlSchema.optional().default(""),
});

export const orderApiBodySchema = z.discriminatedUnion("intent", [
  createOrderBodySchema,
  submitTrxBodySchema,
  resubmitTrxBodySchema,
  lookupBodySchema,
  reviewBodySchema,
]);

export type CreateOrderBody = z.infer<typeof createOrderBodySchema>;
export type SubmitTrxBody = z.infer<typeof submitTrxBodySchema>;
export type ResubmitTrxBody = z.infer<typeof resubmitTrxBodySchema>;
export type LookupBody = z.infer<typeof lookupBodySchema>;
export type ReviewBody = z.infer<typeof reviewBodySchema>;
export type OrderApiBody = z.infer<typeof orderApiBodySchema>;

export const eventNameSchema = z.enum([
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
  "payment_abandon",
  "trx_resubmit",
]);

export type EventName = z.infer<typeof eventNameSchema>;

export const analyticsEventSchema = z.object({
  timestamp: z.string().trim().min(1),
  session_id: z.string().trim().max(120).optional().default(""),
  anon_id: z.string().trim().max(120).optional().default(""),
  event: eventNameSchema,
  variant_id: z.string().trim().max(120).optional().default(""),
  src: z.string().trim().max(120).optional().default(""),
  video_id: z.string().trim().max(120).optional().default(""),
  device: z.string().trim().max(120).optional().default(""),
  in_app_browser: z.boolean().optional().default(false),
  meta: z.record(z.string(), z.unknown()).optional().default({}),
});

export const logEventsBodySchema = z.object({
  events: z.array(analyticsEventSchema).min(1).max(50),
});

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;
export type LogEventsBody = z.infer<typeof logEventsBodySchema>;

export const orderRouteParamsSchema = z.object({
  id: orderIdSchema,
});

export const policyRouteParamsSchema = z.object({
  slug: z.enum([
    "privacy-policy",
    "refund-policy",
    "terms-of-service",
    "shipping-policy",
    "contact-information",
  ]),
});

export const trackSearchParamsSchema = z.object({
  id: z.preprocess((value) => (Array.isArray(value) ? value[0] : value), z.string().optional()),
});
