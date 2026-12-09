import { z } from "zod";

export const ORDER_STATUSES = [
  "payment_pending",
  "verified",
  "mismatch",
  "not_found",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderStatusSchema = z.enum(ORDER_STATUSES);

export const configKeys = [
  "base_price",
  "compare_at_price",
  "bkash_number",
  "delivery_window",
  "marquee_text",
  "promo_marquee",
  "whatsapp_number",
  "active_experiment",
  "offer_deadline",
  "batch_label",
  "site_url",
  "courier_name",
] as const;

export type ConfigKey = (typeof configKeys)[number];
export type ConfigRecord = Record<ConfigKey, string>;

export const configRecordSchema = z.object({
  base_price: z.string(),
  compare_at_price: z.string(),
  bkash_number: z.string(),
  delivery_window: z.string(),
  marquee_text: z.string(),
  promo_marquee: z.string(),
  whatsapp_number: z.string(),
  active_experiment: z.string(),
  offer_deadline: z.string(),
  batch_label: z.string(),
  site_url: z.string(),
  courier_name: z.string(),
});

export const experimentSchema = z.object({
  experiment_id: z.string(),
  variant_id: z.string(),
  weight: z.number(),
  price: z.number().nullable(),
  compare_at_price: z.number().nullable(),
  headline: z.string(),
  cta_text: z.string(),
});

export type Experiment = z.infer<typeof experimentSchema>;

export const experimentsSchema = z.array(experimentSchema);

export const reviewSchema = z.object({
  name: z.string(),
  district: z.string(),
  rating: z.number(),
  text: z.string(),
  photo_url: z.string(),
  date: z.string(),
});

export type Review = z.infer<typeof reviewSchema>;

export const reviewStatsSchema = z.object({
  avg_rating: z.number(),
  approved_count: z.number(),
  delivered_count: z.number(),
  orders_this_week: z.number(),
  units_available: z.number(),
});

export type ReviewStats = z.infer<typeof reviewStatsSchema>;

export const reviewsResponseSchema = z.object({
  reviews: z.array(reviewSchema),
  stats: reviewStatsSchema,
});

export type ReviewsResponse = z.infer<typeof reviewsResponseSchema>;

export const orderSchema = z.object({
  order_id: z.string(),
  created_at: z.string(),
  name: z.string(),
  district: z.string(),
  area: z.string(),
  qty: z.number(),
  price_charged: z.number(),
  status: orderStatusSchema,
});

export type Order = z.infer<typeof orderSchema>;

export const paymentStatusSchema = z.enum(["none", "pending", "verified", "mismatch", "not_found"]);

export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const paymentSchema = z.object({
  status: paymentStatusSchema,
  trx_id: z.string(),
  amount_expected: z.number(),
  amount_received: z.number(),
  amount_due: z.number(),
  verified_at: z.string(),
  pay_deadline: z.string(),
});

export type Payment = z.infer<typeof paymentSchema>;

export const deliverySchema = z
  .object({
    courier: z.string(),
    tracking_code: z.string(),
    consignment_id: z.string(),
    pickup_date: z.string(),
    delivered_date: z.string(),
    status: z.string(),
  })
  .nullable();

export type Delivery = z.infer<typeof deliverySchema>;

export const getOrderResponseSchema = z.object({
  order: orderSchema,
  payment: paymentSchema,
  delivery: deliverySchema,
  reviewed: z.boolean(),
});

export type GetOrderResponse = z.infer<typeof getOrderResponseSchema>;

export const createOrderResultSchema = z.object({
  order_id: z.string(),
  created_at: z.string(),
  duplicate: z.boolean().optional(),
});

export type CreateOrderResult = z.infer<typeof createOrderResultSchema>;

export const submitPaymentResultSchema = z.object({
  status: z.literal("pending"),
  duplicate: z.boolean().optional(),
});

export const resubmitTrxResultSchema = z.object({
  status: z.literal("pending"),
});

export const submitReviewResultSchema = z.object({
  status: z.literal("received"),
});

export const logEventsResultSchema = z.object({
  logged: z.number(),
});
