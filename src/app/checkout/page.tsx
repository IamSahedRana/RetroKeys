import type { Metadata } from "next";
import Link from "next/link";
import { getStoreConfig } from "@/lib/config";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";
import { CheckoutForm } from "@/components/store/checkout-form";
import { TrackOnMount } from "@/components/track/track-on-mount";

export const metadata: Metadata = {
  title: "Checkout - Delivery details | RetroKeys",
  description: "Enter your delivery details to place your RetroKeys order.",
};

function normalizeWaNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `880${digits.slice(1)}`;
  return digits;
}

function buildWhatsAppHref(number: string, message: string): string {
  const normalized = normalizeWaNumber(number);
  if (!normalized) return "";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

type Props = {
  searchParams: Promise<{ qty?: string | string[] }> | { qty?: string | string[] };
};

export default async function CheckoutPage({ searchParams }: Props) {
  const sp = await Promise.resolve(searchParams);
  const rawQty = Array.isArray(sp?.qty) ? sp?.qty[0] : sp?.qty;
  const initialQty = rawQty === "3" ? 3 : rawQty === "2" ? 2 : rawQty === "1" ? 1 : undefined;
  let configError = false;
  let config = null as Awaited<ReturnType<typeof getStoreConfig>> | null;
  try {
    config = await getStoreConfig();
  } catch {
    configError = true;
  }

  const resolvedConfig = config ?? {
    basePrice: 699,
    compareAtPrice: 999,
    bkashNumber: "",
    deliveryWindow: "4-7 days",
    marqueeText: "",
    promoMarquee: "",
    whatsappNumber: "",
    activeExperiment: "",
    offerDeadline: "",
    batchLabel: "",
    siteUrl: "",
    courierName: "",
  };

  const hasRequiredConfig =
    !configError &&
    Number.isFinite(resolvedConfig.basePrice) &&
    resolvedConfig.basePrice > 0 &&
    Boolean(resolvedConfig.deliveryWindow.trim());

  const whatsappHref = buildWhatsAppHref(
    resolvedConfig.whatsappNumber,
    `Hi RetroKeys, I want to place a custom order for ${SITE.productName} (more than 3 pieces).`,
  );

  if (!hasRequiredConfig) {
    return (
      <main className="min-h-screen bg-surface px-lg py-section flex items-center justify-center">
        <div className="w-full max-w-[430px] bg-panel-grey border border-outline-variant rounded-lg p-xl text-center flex flex-col gap-md md:max-w-xl">
          <span className="material-symbols-outlined text-[32px] text-navy mx-auto" aria-hidden="true">
            wifi_off
          </span>
          <h1 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
            We couldn&apos;t load checkout
          </h1>
          <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
            Something went wrong while loading checkout details. Please try again.
          </p>
          <div className="flex flex-col gap-sm pt-sm">
            <Link
              href={ROUTES.checkout}
              className="w-full min-h-12 bg-navy text-on-navy rounded-sm font-label text-label-md flex items-center justify-center"
            >
              Try again
            </Link>
            <Link
              href={ROUTES.home}
              className="font-label text-label-md text-navy underline underline-offset-4"
            >
              Back to product page
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-[884px] flex flex-col pb-[96px]">
      <TrackOnMount event="checkout_view" meta={{ page: "checkout" }} />
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-lg py-md flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <Link
            href={ROUTES.home}
            aria-label="Back to product page"
            className="w-9 h-9 -ml-sm rounded-full flex items-center justify-center text-navy hover:bg-panel-grey transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <h1 className="font-headline text-headline-sm text-navy" data-design-text-token="headline-sm">
            Checkout
          </h1>
          <span className="w-9" aria-hidden="true"></span>
        </div>

        <nav aria-label="Checkout steps" className="flex items-center justify-center gap-md">
          <div className="flex items-center gap-xs">
            <span className="w-6 h-6 rounded-full bg-navy text-on-navy font-label text-label-sm flex items-center justify-center">
              1
            </span>
            <span className="font-label text-label-md text-navy" data-design-text-token="label-md">
              Details
            </span>
          </div>
          <div className="w-8 border-t-2 border-outline-variant"></div>
          <div className="flex items-center gap-xs">
            <span className="w-6 h-6 rounded-full bg-panel-grey border border-outline-variant text-on-surface-secondary font-label text-label-sm flex items-center justify-center">
              2
            </span>
            <span className="font-label text-label-md text-on-surface-secondary" data-design-text-token="label-md">
              Payment
            </span>
          </div>
        </nav>
      </header>

      <CheckoutForm
        productName={SITE.productName}
        deliveryWindow={resolvedConfig.deliveryWindow}
        whatsappHref={whatsappHref}
        initialQty={initialQty}
      />
    </main>
  );
}
