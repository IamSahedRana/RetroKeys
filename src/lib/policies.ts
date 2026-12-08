import { SITE } from "@/lib/site";
import type { PolicySlug } from "@/lib/routes";

export type PolicySection = {
  heading: string;
  paragraphs: string[];
};

export type PolicyPage = {
  slug: PolicySlug;
  title: string;
  intro: string;
  sections: PolicySection[];
};

export const POLICIES: Record<PolicySlug, PolicyPage> = {
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    intro:
      "RetroKeys collects only the information needed to take your order, confirm payment, deliver your product, and improve the site experience.",
    sections: [
      {
        heading: "Information we collect",
        paragraphs: [
          "When you place an order, we collect your name, phone number, address, and order details.",
          "When you submit payment, we collect the bKash TrxID you provide (and payer number if you enter it).",
          "We also collect anonymous usage events on the site (for example page views and button clicks) and use Microsoft Clarity to understand how visitors use the site.",
        ],
      },
      {
        heading: "How we use your information",
        paragraphs: [
          "We use your information to process orders, verify bKash payments, arrange delivery, send order updates, and respond to support requests.",
          "We do not sell your personal information.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [
          `If you have a privacy question, contact us at ${SITE.supportEmail}. Support hours: ${SITE.supportHours}.`,
        ],
      },
    ],
  },
  "refund-policy": {
    slug: "refund-policy",
    title: "Refund Policy",
    intro:
      "RetroKeys uses prepaid bKash orders only. We keep refunds simple and fair.",
    sections: [
      {
        heading: "If we cannot deliver",
        paragraphs: [
          "If we cannot deliver your order, you will receive a full bKash refund.",
        ],
      },
      {
        heading: "Faulty product replacement",
        paragraphs: [
          "If the product is faulty, we offer a 7-day easy replacement. Please contact support with your order ID and details.",
        ],
      },
      {
        heading: "Payment verification",
        paragraphs: [
          "Orders are processed after bKash payment is verified. If a payment cannot be verified, we will contact you using the details from your order.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [
          `For refund or replacement help, email ${SITE.supportEmail}. Support hours: ${SITE.supportHours}.`,
        ],
      },
    ],
  },
  "terms-of-service": {
    slug: "terms-of-service",
    title: "Terms of Service",
    intro:
      "By using the RetroKeys website and placing an order, you agree to these terms.",
    sections: [
      {
        heading: "Orders and payment",
        paragraphs: [
          "RetroKeys accepts prepaid orders paid by bKash Send Money only. Cash on delivery is not available.",
          "An order is confirmed for processing after your bKash payment is verified.",
        ],
      },
      {
        heading: "Pricing and availability",
        paragraphs: [
          "Prices are shown on the product and checkout pages. The price charged is the price confirmed at checkout for your order.",
        ],
      },
      {
        heading: "Delivery",
        paragraphs: [
          "We pack orders within 24–48 hours after payment is verified. Delivery time is counted from payment verification and follows the delivery window shown on the site.",
        ],
      },
      {
        heading: "Reviews",
        paragraphs: [
          "Reviews are accepted only for real orders and may be reviewed before being shown on the site.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [
          `For questions about these terms, contact ${SITE.supportEmail}. Support hours: ${SITE.supportHours}.`,
        ],
      },
    ],
  },
  "shipping-policy": {
    slug: "shipping-policy",
    title: "Shipping Policy",
    intro:
      "We ship RetroKeys orders across Bangladesh with insured and trackable shipping.",
    sections: [
      {
        heading: "Processing time",
        paragraphs: [
          "We pack your order within 24–48 hours after payment is verified.",
        ],
      },
      {
        heading: "Delivery time",
        paragraphs: [
          "Delivery takes the delivery window shown on the site (default 4–7 days), counted from payment verification.",
          "After your order is shipped, tracking updates are shared on WhatsApp and on the order tracking page when available.",
        ],
      },
      {
        heading: "Shipping coverage",
        paragraphs: [
          "We deliver across Bangladesh. Delivery is prepaid (bKash) only.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [
          `For shipping questions, contact ${SITE.supportEmail}. Support hours: ${SITE.supportHours}.`,
        ],
      },
    ],
  },
  "contact-information": {
    slug: "contact-information",
    title: "Contact Information",
    intro: "Need help with an order, payment, or delivery? We’re here to help.",
    sections: [
      {
        heading: "Support",
        paragraphs: [
          `Email: ${SITE.supportEmail}`,
          `Support hours: ${SITE.supportHours}`,
        ],
      },
      {
        heading: "Order help",
        paragraphs: [
          "For payment or order issues, please keep your order ID and bKash TrxID ready so we can help faster.",
        ],
      },
    ],
  },
};

export function getPolicy(slug: string): PolicyPage | null {
  if (slug in POLICIES) {
    return POLICIES[slug as PolicySlug];
  }
  return null;
}
