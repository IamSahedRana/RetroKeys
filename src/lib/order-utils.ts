import type { OrderStatus, PaymentStatus } from "@/lib/types";

export type OrderView =
  | "pay"
  | "verifying"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "mismatch"
  | "not_found"
  | "cancelled"
  | "refunded";

export function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  return `৳${Number.isInteger(rounded) ? rounded : rounded.toFixed(2)}`;
}

export function firstName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0];
}

export function resolveOrderView(
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
): OrderView {
  switch (orderStatus) {
    case "mismatch":
      return "mismatch";
    case "not_found":
      return "not_found";
    case "cancelled":
      return "cancelled";
    case "refunded":
      return "refunded";
    case "shipped":
      return "shipped";
    case "delivered":
      return "delivered";
    case "packed":
    case "verified":
      return "confirmed";
    case "payment_pending":
    default:
      if (paymentStatus === "verified") return "confirmed";
      if (paymentStatus === "mismatch") return "mismatch";
      if (paymentStatus === "not_found") return "not_found";
      if (paymentStatus === "pending") return "verifying";
      return "pay";
  }
}

export function isPayable(orderStatus: OrderStatus, paymentStatus: PaymentStatus): boolean {
  return resolveOrderView(orderStatus, paymentStatus) === "pay";
}

export function parseDeliveryWindow(window: string): { min: number; max: number } | null {
  const matches = window.match(/\d+/g);
  if (!matches || matches.length === 0) {
    return null;
  }
  const nums = matches
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value >= 0);
  if (nums.length === 0) {
    return null;
  }
  return { min: nums[0], max: nums[1] ?? nums[0] };
}

export function computeDeliveryRange(verifiedAt: string, window: string): string | null {
  const base = new Date(verifiedAt);
  if (Number.isNaN(base.getTime())) {
    return null;
  }
  const parsed = parseDeliveryWindow(window);
  if (!parsed) {
    return null;
  }
  const start = new Date(base.getTime());
  start.setDate(start.getDate() + parsed.min);
  const end = new Date(base.getTime());
  end.setDate(end.getDate() + parsed.max);
  const formatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

export function formatTimestamp(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDeadline(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return trimmed;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function normalizeWaNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `880${digits.slice(1)}`;
  return digits;
}

export function buildSupportHref(number: string, message: string): string | null {
  const normalized = normalizeWaNumber(number);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
