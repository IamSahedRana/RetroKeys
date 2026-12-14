"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ROUTES } from "@/lib/routes";
import { track } from "@/lib/track";

type StickyElementsProps = {
  price: number;
  compareAtPrice: number;
  ctaText: string;
  productName: string;
  whatsappNumber: string;
  whatsappHref: string;
  checkoutHref?: string;
};

function formatTk(amount: number): string {
  return `${amount} Tk`;
}

export function StickyElements({
  price,
  compareAtPrice,
  ctaText,
  productName,
  whatsappNumber,
  whatsappHref,
  checkoutHref = ROUTES.checkout,
}: StickyElementsProps) {
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const target = document.getElementById("hero-buy-buttons");
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setShowSticky(!entry.isIntersecting && entry.boundingClientRect.bottom < 64);
      },
      { threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {whatsappNumber ? (
        <a
          id="floating-whatsapp"
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Need help? Chat on WhatsApp"
          onClick={() => track("whatsapp_click", { position: "floating" })}
          className="fixed bottom-[84px] right-4 md:right-6 z-40 h-[40px] px-md rounded-full bg-success text-surface shadow-soft inline-flex items-center gap-xs hover:opacity-95 transition-opacity duration-state-change"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.04 14.69 2 12.04 2ZM17.6 15.93C17.36 16.6 16.21 17.21 15.67 17.29C15.17 17.36 14.54 17.39 13.84 17.17C13.42 17.04 12.88 16.86 12.19 16.56C9.3 15.31 7.41 12.4 7.26 12.2C7.12 12.01 6.08 10.63 6.08 9.2C6.08 7.77 6.83 7.07 7.1 6.78C7.37 6.49 7.68 6.42 7.88 6.42C8.08 6.42 8.27 6.42 8.44 6.43C8.62 6.44 8.86 6.36 9.1 6.94C9.34 7.53 9.93 8.97 10 9.11C10.07 9.25 10.12 9.42 10.02 9.61C9.92 9.81 9.87 9.93 9.73 10.09C9.59 10.25 9.44 10.45 9.31 10.58C9.17 10.72 9.03 10.87 9.19 11.14C9.35 11.41 9.9 12.31 10.71 13.03C11.75 13.96 12.63 14.25 12.91 14.39C13.19 14.53 13.35 14.51 13.52 14.32C13.69 14.13 14.24 13.48 14.43 13.19C14.62 12.9 14.81 12.95 15.08 13.05C15.35 13.15 16.79 13.86 17.08 14C17.37 14.15 17.56 14.22 17.63 14.34C17.71 14.46 17.71 15.05 17.6 15.93Z" />
          </svg>
          <span className="font-label text-label-sm" data-design-text-token="label-sm">Need help?</span>
        </a>
      ) : null}

      <button
        id="back-to-top"
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`fixed bottom-[84px] left-4 md:left-6 z-30 w-[44px] h-[44px] rounded-full bg-navy text-on-navy shadow-soft flex items-center justify-center transition-opacity duration-sticky-enter ${showSticky ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">keyboard_arrow_up</span>
      </button>

      <div
        id="sticky-bar"
        className={`fixed bottom-0 left-0 right-0 w-full bg-surface/95 backdrop-blur shadow-sticky px-lg md:px-2xl z-30 transition-transform duration-sticky-enter ${showSticky ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-md">
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">{productName}</span>
            <div className="flex items-center gap-xs tabular-nums">
              <span className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">{formatTk(price)}</span>
              {compareAtPrice > price ? (
                <span className="font-body text-caption-xs text-on-surface-secondary line-through" data-design-text-token="caption-xs">Tk {compareAtPrice.toFixed(2)}</span>
              ) : null}
            </div>
          </div>
          <Link
            href={checkoutHref}
            onClick={() => track("order_now_click", { position: "sticky" })}
            className="w-[108px] h-[44px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center shrink-0"
          >
            <span data-design-text-token="label-md">{ctaText}</span>
          </Link>
        </div>
      </div>
    </>
  );
}
