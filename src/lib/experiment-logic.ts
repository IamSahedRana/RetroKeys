import type { Experiment } from "@/lib/types";

export const EXP_COOKIE = "rk_exp";
export const EXP_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export type VariantSelection = {
  variantId: string;
  price: number;
  compareAtPrice: number;
  headline: string;
  ctaText: string;
};

export type VariantConfigFallback = {
  basePrice: number;
  compareAtPrice: number;
};

export function parseExperimentCookie(value: string | undefined | null): { experimentId: string; variantId: string } | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;
  const idx = raw.indexOf(":");
  if (idx <= 0) return null;
  const experimentId = raw.slice(0, idx).trim();
  const variantId = raw.slice(idx + 1).trim();
  if (!experimentId || !variantId) return null;
  if (experimentId.length > 120 || variantId.length > 120) return null;
  return { experimentId, variantId };
}

export function formatExperimentCookie(experimentId: string, variantId: string): string {
  return `${experimentId}:${variantId}`;
}

export function isValidExperimentRow(row: Experiment): boolean {
  if (!row || typeof row !== "object") return false;
  if (typeof row.experiment_id !== "string" || !row.experiment_id.trim()) return false;
  if (typeof row.variant_id !== "string" || !row.variant_id.trim()) return false;
  if (typeof row.weight !== "number" || !Number.isFinite(row.weight) || row.weight < 0) return false;
  return true;
}

export function getRunningVariants(experiments: Experiment[] | null | undefined, activeExperimentId: string | null | undefined): Experiment[] {
  const active = (activeExperimentId || "").trim();
  if (!active || !Array.isArray(experiments)) return [];
  return experiments.filter((row) => isValidExperimentRow(row) && row.experiment_id.trim() === active);
}

export function pickWeightedVariant(
  variants: Experiment[],
  randomFn: () => number = Math.random,
): Experiment | null {
  const valid = variants.filter(isValidExperimentRow);
  if (valid.length === 0) return null;

  const weights = valid.map((v) => (Number.isFinite(v.weight) && v.weight > 0 ? v.weight : 0));
  const total = weights.reduce((sum, w) => sum + w, 0);

  if (total <= 0) {
    // All-zero (or negative, already filtered) weights: distribute equally.
    const r = clamp01(randomFn());
    const index = Math.min(valid.length - 1, Math.floor(r * valid.length));
    return valid[index] ?? valid[0] ?? null;
  }

  const r = clamp01(randomFn()) * total;
  let cumulative = 0;
  for (let i = 0; i < valid.length; i++) {
    cumulative += weights[i];
    if (r < cumulative) return valid[i];
  }
  return valid[valid.length - 1] ?? null;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value >= 1) return 0.999999999999;
  return value;
}

function positiveNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function resolveVariantSelection(
  selected: Experiment | null | undefined,
  config: VariantConfigFallback,
): VariantSelection {
  const basePrice = positiveNumber(config.basePrice) ?? 699;
  const baseCompare = positiveNumber(config.compareAtPrice) ?? 999;

  const variantId = selected && typeof selected.variant_id === "string" ? selected.variant_id.trim() : "";
  const price = positiveNumber(selected?.price) ?? basePrice;
  const compareAtPrice = positiveNumber(selected?.compare_at_price) ?? baseCompare;
  const headline =
    selected && typeof selected.headline === "string" && selected.headline.trim()
      ? selected.headline.trim()
      : "Retro Audio recorder";
  const ctaText =
    selected && typeof selected.cta_text === "string" && selected.cta_text.trim()
      ? selected.cta_text.trim()
      : "ORDER NOW";

  return {
    variantId,
    price,
    compareAtPrice,
    headline,
    ctaText,
  };
}
