import "server-only";

import type { StoreConfig } from "@/lib/config";
import { getExperiments } from "@/lib/sheets";
import {
  getRunningVariants,
  parseExperimentCookie,
  resolveVariantSelection,
  type VariantSelection,
} from "@/lib/experiment-logic";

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

export async function getVariantContent(
  cookies: CookieReader,
  config: StoreConfig,
): Promise<VariantContent> {
  const fallback = {
    basePrice: config.basePrice,
    compareAtPrice: config.compareAtPrice,
  };

  try {
    const parsed = parseExperimentCookie(cookies.get("rk_exp")?.value);
    if (!parsed) {
      return toVariantContent(resolveVariantSelection(null, fallback));
    }

    const experiments = await getExperiments();
    const running = getRunningVariants(experiments, config.activeExperiment);
    const match = running.find(
      (row) =>
        row.experiment_id.trim() === parsed.experimentId &&
        row.variant_id.trim() === parsed.variantId,
    );

    return toVariantContent(resolveVariantSelection(match ?? null, fallback));
  } catch {
    return toVariantContent(resolveVariantSelection(null, fallback));
  }
}

function toVariantContent(selection: VariantSelection): VariantContent {
  return {
    variantId: selection.variantId,
    headline: selection.headline,
    ctaText: selection.ctaText,
    price: selection.price,
    compareAtPrice: selection.compareAtPrice,
  };
}
