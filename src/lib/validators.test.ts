import { describe, expect, it } from "vitest";
import {
  isValidBdPhone,
  isValidTrxId,
  normalizeBdPhone,
  normalizeOrderId,
  normalizeTrxId,
} from "./validators";

describe("phone normalization", () => {
  it("normalizes common Bangladeshi formats", () => {
    expect(normalizeBdPhone("01712345678")).toBe("01712345678");
    expect(normalizeBdPhone("+8801712345678")).toBe("01712345678");
    expect(normalizeBdPhone("8801712345678")).toBe("01712345678");
    expect(normalizeBdPhone(" 01712-345-678 ")).toBe("01712345678");
  });

  it("validates normalized BD phones", () => {
    expect(isValidBdPhone("01712345678")).toBe(true);
    expect(isValidBdPhone("+8801712345678")).toBe(true);
    expect(isValidBdPhone("01212345678")).toBe(false);
    expect(isValidBdPhone("0171234567")).toBe(false);
  });
});

describe("TrxID normalization", () => {
  it("trims and uppercases TrxID", () => {
    expect(normalizeTrxId("  ab12cd34 ")).toBe("AB12CD34");
  });

  it("validates TrxID format", () => {
    expect(isValidTrxId("AB12CD34")).toBe(true);
    expect(isValidTrxId("ab12cd34")).toBe(true);
    expect(isValidTrxId("ABC123")).toBe(false);
    expect(isValidTrxId("AB12-CD34")).toBe(false);
  });
});

describe("order id normalization", () => {
  it("normalizes order IDs", () => {
    expect(normalizeOrderId(" rk-1004 ")).toBe("RK-1004");
  });
});
