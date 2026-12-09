import "server-only";

import type { StoreConfig } from "@/lib/config";

export type VariantContent = {
  variantId: string;
  headline: string;
  ctaText: string;
  price: number;
  compareAtPrice: number;
};

type CookieReader = {
  get(name: string): { value: string } | undefined;
};

export function getVariantContent(
  _cookies: CookieReader,
  config: StoreConfig,
): VariantContent {
  // Phase 7 will read the rk_exp cookie and resolve experiment variants.
  return {
    variantId: "",
    headline: "Retro Audio recorder",
    ctaText: "ORDER NOW",
    price: config.basePrice,
    compareAtPrice: config.compareAtPrice,
  };
}
