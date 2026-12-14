"use client";

import { useState } from "react";
import { ROUTES } from "@/lib/routes";
import { TrackedAnchor, TrackedLink } from "@/components/track/tracked-link";
import { StickyElements } from "@/components/store/sticky-elements";
import { getPriceForQty, PRICE_BY_QTY, COMPARE_AT_BY_QTY } from "@/lib/pricing";

type Props = {
  ctaText: string;
  productName: string;
  whatsappNumber: string;
  whatsappHref: string;
};

const OPTIONS = [
  { qty: 1 as const, label: "1 piece", note: "Free delivery" },
  { qty: 2 as const, label: "2 pieces", note: "Free delivery" },
  { qty: 3 as const, label: "3 pieces", note: "Free delivery" },
];

export function PurchaseOptions({ ctaText, productName, whatsappNumber, whatsappHref }: Props) {
  const [qty, setQty] = useState<1 | 2 | 3>(1);
  const selectedPrice = getPriceForQty(qty);

  return (
    <>
      <div className="flex flex-col gap-sm" aria-label="Pricing options">
        <div className="grid grid-cols-1 gap-sm">
          {OPTIONS.map((option) => {
            const selected = qty === option.qty;
            return (
              <button
                key={option.qty}
                type="button"
                onClick={() => setQty(option.qty)}
                aria-pressed={selected}
                className={`w-full rounded-DEFAULT border px-lg py-md flex items-center justify-between gap-md text-left transition-colors duration-state-change ${
                  selected ? "border-2 border-sky-blue bg-light-blue" : "border-outline-variant bg-surface hover:bg-panel-grey"
                }`}
              >
                <div className="flex items-center gap-md">
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? "border-sky-blue" : "border-outline"}`}>
                    {selected ? <span className="w-2 h-2 rounded-full bg-sky-blue"></span> : null}
                  </span>
                  <div className="flex flex-col">
                    <span className={`font-label text-label-lg ${selected ? "text-on-light-blue" : "text-on-surface"}`} data-design-text-token="label-lg">{option.label}</span>
                    <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">{option.note}</span>
                  </div>
                </div>
                <div className="flex items-center gap-xs tabular-nums shrink-0">
                  <span className="font-title text-title-md text-navy" data-design-text-token="title-md">{PRICE_BY_QTY[option.qty]} Tk</span>
                  <span className="font-body text-caption-xs text-on-surface-secondary line-through" data-design-text-token="caption-xs">{COMPARE_AT_BY_QTY[option.qty]} Tk</span>
                </div>
              </button>
            );
          })}
        </div>
        <p className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
          Free delivery on all orders. Need more than 3?{" "}
          {whatsappHref ? (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-navy underline underline-offset-4">Order via WhatsApp</a>
          ) : (
            <span className="text-navy">Contact us for a custom order</span>
          )}
          .
        </p>
      </div>

      <div id="hero-buy-buttons" className="flex flex-col gap-sm pt-xs">
        <TrackedLink
          href={`${ROUTES.checkout}?qty=${qty}`}
          event="order_now_click"
          meta={{ position: "hero", qty }}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="w-full min-h-12 px-2xl bg-navy hover:bg-navy-hover text-on-navy rounded-sm uppercase font-label text-label-lg flex items-center justify-center transition-colors duration-state-change ease-state-change"
        >
          <span data-design-text-token="label-lg">{ctaText}</span>
        </TrackedLink>

        {whatsappHref ? (
          <>
            <TrackedAnchor
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              event="whatsapp_click"
              meta={{ position: "hero", qty }}
              className="w-full min-h-12 px-lg bg-surface hover:bg-success-tint border-2 border-success text-success rounded-sm flex items-center justify-center gap-sm transition-colors duration-state-change ease-state-change"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="shrink-0" aria-hidden="true">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.04 14.69 2 12.04 2ZM17.6 15.93C17.36 16.6 16.21 17.21 15.67 17.29C15.17 17.36 14.54 17.39 13.84 17.17C13.42 17.04 12.88 16.86 12.19 16.56C9.3 15.31 7.41 12.4 7.26 12.2C7.12 12.01 6.08 10.63 6.08 9.2C6.08 7.77 6.83 7.07 7.1 6.78C7.37 6.49 7.68 6.42 7.88 6.42C8.08 6.42 8.27 6.42 8.44 6.43C8.62 6.44 8.86 6.36 9.1 6.94C9.34 7.53 9.93 8.97 10 9.11C10.07 9.25 10.12 9.42 10.02 9.61C9.92 9.81 9.87 9.93 9.73 10.09C9.59 10.25 9.44 10.45 9.31 10.58C9.17 10.72 9.03 10.87 9.19 11.14C9.35 11.41 9.9 12.31 10.71 13.03C11.75 13.96 12.63 14.25 12.91 14.39C13.19 14.53 13.35 14.51 13.52 14.32C13.69 14.13 14.24 13.48 14.43 13.19C14.62 12.9 14.81 12.95 15.08 13.05C15.35 13.15 16.79 13.86 17.08 14C17.37 14.15 17.56 14.22 17.63 14.34C17.71 14.46 17.71 15.05 17.6 15.93Z" />
              </svg>
              <span className="font-label text-label-lg uppercase" data-design-text-token="label-lg">ORDER VIA WHATSAPP</span>
            </TrackedAnchor>
            <p className="font-body text-caption-xs text-on-surface-secondary text-center" data-design-text-token="caption-xs">Or tap above to order directly via WhatsApp message</p>
          </>
        ) : null}
      </div>

      <StickyElements
        price={selectedPrice}
        compareAtPrice={COMPARE_AT_BY_QTY[qty]}
        ctaText={ctaText}
        productName={productName}
        whatsappNumber={whatsappNumber}
        whatsappHref={whatsappHref}
        checkoutHref={`${ROUTES.checkout}?qty=${qty}`}
      />
    </>
  );
}
