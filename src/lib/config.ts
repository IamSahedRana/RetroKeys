import "server-only";

import { getConfig } from "@/lib/sheets";
import type { ConfigRecord } from "@/lib/types";

export const DEFAULT_CONFIG: ConfigRecord = {
  base_price: "699",
  compare_at_price: "999",
  bkash_number: "",
  delivery_window: "4–7 days",
  marquee_text: "",
  promo_marquee: "",
  whatsapp_number: "",
  active_experiment: "",
  offer_deadline: "",
  batch_label: "",
  site_url: "",
  courier_name: "",
};

export type StoreConfig = {
  basePrice: number;
  compareAtPrice: number;
  bkashNumber: string;
  deliveryWindow: string;
  marqueeText: string;
  promoMarquee: string;
  whatsappNumber: string;
  activeExperiment: string;
  offerDeadline: string;
  batchLabel: string;
  siteUrl: string;
  courierName: string;
};

function toPositiveNumber(value: string, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

export function parseStoreConfig(record: ConfigRecord): StoreConfig {
  return {
    basePrice: toPositiveNumber(record.base_price, Number(DEFAULT_CONFIG.base_price)),
    compareAtPrice: toPositiveNumber(record.compare_at_price, Number(DEFAULT_CONFIG.compare_at_price)),
    bkashNumber: record.bkash_number.trim(),
    deliveryWindow: record.delivery_window.trim() || DEFAULT_CONFIG.delivery_window,
    marqueeText: record.marquee_text.trim(),
    promoMarquee: record.promo_marquee.trim(),
    whatsappNumber: record.whatsapp_number.trim(),
    activeExperiment: record.active_experiment.trim(),
    offerDeadline: record.offer_deadline.trim(),
    batchLabel: record.batch_label.trim(),
    siteUrl: record.site_url.trim(),
    courierName: record.courier_name.trim(),
  };
}

export async function getStoreConfig(): Promise<StoreConfig> {
  try {
    const record = await getConfig();
    return parseStoreConfig({ ...DEFAULT_CONFIG, ...record });
  } catch {
    return parseStoreConfig(DEFAULT_CONFIG);
  }
}
