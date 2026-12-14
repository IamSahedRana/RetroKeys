export const MAX_QTY = 3;

export const PRICE_BY_QTY: Record<1 | 2 | 3, number> = {
  1: 375,
  2: 649,
  3: 899,
};

export function normalizeQty(value: unknown): 1 | 2 | 3 {
  const n = typeof value === "number" ? value : Number(value);
  if (n === 3) return 3;
  if (n === 2) return 2;
  return 1;
}

export function getPriceForQty(qty: unknown): number {
  return PRICE_BY_QTY[normalizeQty(qty)];
}

export function getCompareAtForQty(qty: unknown): number {
  const q = normalizeQty(qty);
  if (q === 1) return 699;
  if (q === 2) return 1398;
  return 2097;
}

export function getSavingsForQty(qty: unknown): number {
  const q = normalizeQty(qty);
  return getCompareAtForQty(q) - getPriceForQty(q);
}

export function formatQtyLabel(qty: unknown): string {
  const q = normalizeQty(qty);
  return q === 1 ? "1 piece" : `${q} pieces`;
}
