import { describe, expect, it } from "vitest";
import {
  formatExperimentCookie,
  getRunningVariants,
  parseExperimentCookie,
  pickWeightedVariant,
  resolveVariantSelection,
} from "./experiment-logic";
import type { Experiment } from "./types";

const makeExp = (overrides: Partial<Experiment> = {}): Experiment => ({
  experiment_id: "exp1",
  variant_id: "v1",
  weight: 1,
  price: 699,
  compare_at_price: 999,
  headline: "Retro Audio recorder",
  cta_text: "ORDER NOW",
  ...overrides,
});

describe("experiment cookie", () => {
  it("parses and formats rk_exp cookie", () => {
    expect(parseExperimentCookie("exp1:v2")).toEqual({ experimentId: "exp1", variantId: "v2" });
    expect(formatExperimentCookie("exp1", "v2")).toBe("exp1:v2");
  });

  it("rejects invalid cookie values", () => {
    expect(parseExperimentCookie("")).toBeNull();
    expect(parseExperimentCookie("exp1")).toBeNull();
    expect(parseExperimentCookie(":v2")).toBeNull();
    expect(parseExperimentCookie("exp1:")).toBeNull();
  });
});

describe("getRunningVariants", () => {
  it("returns only variants for the active experiment and ignores invalid rows", () => {
    const rows: Experiment[] = [
      makeExp({ experiment_id: "exp1", variant_id: "a", weight: 1 }),
      makeExp({ experiment_id: "exp2", variant_id: "b", weight: 1 }),
      makeExp({ experiment_id: "exp1", variant_id: "", weight: 1 }),
      makeExp({ experiment_id: "exp1", variant_id: "c", weight: -1 }),
    ];
    expect(getRunningVariants(rows, "exp1").map((r) => r.variant_id)).toEqual(["a"]);
  });

  it("returns empty when no active experiment or no rows", () => {
    expect(getRunningVariants([makeExp()], "")).toEqual([]);
    expect(getRunningVariants(null, "exp1")).toEqual([]);
  });
});

describe("pickWeightedVariant", () => {
  it("picks by weight", () => {
    const variants = [
      makeExp({ variant_id: "a", weight: 1 }),
      makeExp({ variant_id: "b", weight: 3 }),
    ];
    expect(pickWeightedVariant(variants, () => 0)?.variant_id).toBe("a");
    expect(pickWeightedVariant(variants, () => 0.24)?.variant_id).toBe("a");
    expect(pickWeightedVariant(variants, () => 0.25)?.variant_id).toBe("b");
    expect(pickWeightedVariant(variants, () => 0.99)?.variant_id).toBe("b");
  });

  it("handles all-zero weights by distributing equally", () => {
    const variants = [
      makeExp({ variant_id: "a", weight: 0 }),
      makeExp({ variant_id: "b", weight: 0 }),
      makeExp({ variant_id: "c", weight: 0 }),
    ];
    expect(pickWeightedVariant(variants, () => 0)?.variant_id).toBe("a");
    expect(pickWeightedVariant(variants, () => 0.34)?.variant_id).toBe("b");
    expect(pickWeightedVariant(variants, () => 0.67)?.variant_id).toBe("c");
  });

  it("ignores invalid rows and returns null when none valid", () => {
    const variants = [
      makeExp({ variant_id: "", weight: 1 }),
      makeExp({ variant_id: "ok", weight: -1 }),
    ];
    expect(pickWeightedVariant(variants, () => 0)).toBeNull();
  });
});

describe("resolveVariantSelection", () => {
  it("uses variant price/content when present", () => {
    const selected = makeExp({
      variant_id: "v2",
      price: 799,
      compare_at_price: 1099,
      headline: "New headline",
      cta_text: "BUY NOW",
    });
    expect(resolveVariantSelection(selected, { basePrice: 699, compareAtPrice: 999 })).toEqual({
      variantId: "v2",
      price: 799,
      compareAtPrice: 1099,
      headline: "New headline",
      ctaText: "BUY NOW",
    });
  });

  it("falls back to config for invalid/missing variant", () => {
    expect(resolveVariantSelection(null, { basePrice: 699, compareAtPrice: 999 })).toEqual({
      variantId: "",
      price: 699,
      compareAtPrice: 999,
      headline: "Retro Audio recorder",
      ctaText: "ORDER NOW",
    });
  });

  it("falls back to config when selected variant has missing/invalid price", () => {
    const selected = makeExp({ variant_id: "v3", price: null, compare_at_price: 0, headline: "", cta_text: "" });
    expect(resolveVariantSelection(selected, { basePrice: 650, compareAtPrice: 900 })).toEqual({
      variantId: "v3",
      price: 650,
      compareAtPrice: 900,
      headline: "Retro Audio recorder",
      ctaText: "ORDER NOW",
    });
  });
});
