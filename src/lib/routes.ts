export const POLICY_SLUGS = [
  "privacy-policy",
  "refund-policy",
  "terms-of-service",
  "shipping-policy",
  "contact-information",
] as const;

export type PolicySlug = (typeof POLICY_SLUGS)[number];

export const ROUTES = {
  home: "/",
  checkout: "/checkout",
  track: "/track",
  trackWithId: (orderId: string) => `/track?id=${encodeURIComponent(orderId)}`,
  order: (orderId: string) => `/order/${encodeURIComponent(orderId)}`,
  orderPay: (orderId: string) => `/order/${encodeURIComponent(orderId)}/pay`,
  review: (orderId: string) => `/review/${encodeURIComponent(orderId)}`,
  policy: (slug: PolicySlug) => `/policies/${slug}`,
} as const;
