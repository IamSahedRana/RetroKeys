import type { Metadata } from "next";
import Link from "next/link";
import { getOrderAccess } from "@/lib/auth";
import { getStoreConfig } from "@/lib/config";
import { SheetsError } from "@/lib/errors";
import { getOrder } from "@/lib/sheets";
import { isValidOrderId, normalizeOrderId, trackSearchParamsSchema } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import type { GetOrderResponse } from "@/lib/types";
import { TrackLookupForm } from "@/components/order/track-lookup-form";
import { TrackResult } from "@/components/order/track-result";

export const instant = false;

export const metadata: Metadata = {
  title: "Track your order - RetroKeys",
  description: "Check live delivery updates for your RetroKeys order.",
};

const NOT_FOUND_MESSAGE =
  "We couldn't find an order with those details. Please check your Order ID and phone number.";
const LOAD_ERROR_MESSAGE = "We couldn't load tracking right now. Please try again.";

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = trackSearchParamsSchema.safeParse(await searchParams);
  const rawId = parsed.success ? parsed.data.id : undefined;
  const normalizedId = rawId ? normalizeOrderId(rawId) : "";
  const orderId = normalizedId && isValidOrderId(normalizedId) ? normalizedId : "";

  let result: GetOrderResponse | null = null;
  let initialMessage: string | undefined;

  if (orderId) {
    const access = await getOrderAccess(orderId);
    if (access) {
      try {
        result = await getOrder({ order_id: orderId, phone: access.phone });
      } catch (error) {
        initialMessage =
          error instanceof SheetsError && error.code === "NOT_FOUND"
            ? NOT_FOUND_MESSAGE
            : LOAD_ERROR_MESSAGE;
      }
    }
  }

  const config = await getStoreConfig();

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
      <section
        aria-label="Track your order lookup"
        className="bg-navy text-on-navy px-lg pt-md pb-2xl flex flex-col gap-lg"
      >
        <div className="flex items-center justify-between">
          <Link
            href={ROUTES.home}
            aria-label="Back to RetroKeys"
            className="w-9 h-9 -ml-sm rounded-full flex items-center justify-center text-on-navy hover:bg-navy-hover transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <span className="font-brand text-title-md text-on-navy" data-design-text-token="title-md">
            RetroKeys
          </span>
          <span className="w-9" aria-hidden="true"></span>
        </div>

        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-on-navy" data-design-text-token="headline-lg">
            Track your order
          </h1>
          <p
            className="font-body text-body-sm text-on-navy/80 text-pretty"
            data-design-text-token="body-sm"
          >
            Enter your Order ID and phone number to view live parcel updates.
          </p>
        </div>

        <TrackLookupForm prefilledOrderId={orderId} initialMessage={initialMessage} />

        {orderId && !result && !initialMessage ? (
          <p
            className="font-body text-caption-xs text-on-navy/75 text-pretty"
            data-design-text-token="caption-xs"
          >
            Enter the phone number you used at checkout to open order {orderId}.
          </p>
        ) : null}
      </section>

      <div className="px-lg py-xl flex flex-col gap-lg flex-1 bg-surface">
        {result ? (
          <TrackResult data={result} config={config} />
        ) : (
          <section
            aria-label="Tracking help"
            className="bg-panel-grey border border-outline-variant rounded-md p-lg flex items-center gap-md"
          >
            <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px] text-navy" aria-hidden="true">
                local_shipping
              </span>
            </div>
            <p
              className="font-body text-body-sm text-on-surface-secondary leading-snug"
              data-design-text-token="body-sm"
            >
              Your live parcel updates will appear here after you enter both details above.
            </p>
          </section>
        )}

        <Link
          href={ROUTES.home}
          className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span data-design-text-token="label-md">Continue shopping</span>
        </Link>
      </div>
    </main>
  );
}
