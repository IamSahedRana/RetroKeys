import type { Metadata } from "next";
import Link from "next/link";
import { getOrderAccess } from "@/lib/auth";
import { SheetsError } from "@/lib/errors";
import { getOrder } from "@/lib/sheets";
import { isValidOrderId, normalizeOrderId } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";
import { PhoneVerificationForm } from "@/components/order/phone-verification-form";
import { ReviewExperience } from "@/components/order/review-experience";

export const instant = false;

export const metadata: Metadata = {
  title: "Review your order - RetroKeys",
  description: "Share your experience with the Retro Audio recorder.",
};

type MessageTone = "neutral" | "warning" | "success" | "info";

const TONE_CLASSES: Record<MessageTone, string> = {
  neutral: "bg-panel-grey border-outline-variant text-navy",
  warning: "bg-amber-tint border-amber/20 text-amber",
  success: "bg-success-tint border-success/20 text-success",
  info: "bg-light-blue border-sky-blue/40 text-navy",
};

function ReviewPageMessage({
  orderId,
  title,
  message,
  tone = "neutral",
  icon = "reviews",
  primaryHref,
  primaryLabel,
  showRetry = false,
}: {
  orderId?: string;
  title: string;
  message: string;
  tone?: MessageTone;
  icon?: string;
  primaryHref?: string;
  primaryLabel?: string;
  showRetry?: boolean;
}) {
  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-lg py-md flex items-center justify-between">
        <Link
          href={ROUTES.home}
          aria-label="Back to product page"
          className="w-9 h-9 -ml-sm rounded-full flex items-center justify-center text-navy hover:bg-panel-grey transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            arrow_back
          </span>
        </Link>
        <span className="font-headline text-headline-sm text-navy" data-design-text-token="headline-sm">
          {orderId ? `Review ${orderId}` : "Review"}
        </span>
        <span className="w-9" aria-hidden="true"></span>
      </header>

      <div className="px-lg py-2xl flex flex-col gap-xl flex-1 items-center justify-center text-center">
        <div
          className={`w-20 h-20 rounded-full border flex items-center justify-center ${TONE_CLASSES[tone]}`}
        >
          <span
            className="material-symbols-outlined text-[38px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            {icon}
          </span>
        </div>
        <div className="flex flex-col gap-sm">
          <h1
            className="font-headline text-headline-md text-navy text-balance"
            data-design-text-token="headline-md"
          >
            {title}
          </h1>
          <p
            className="font-body text-body-sm text-on-surface-secondary text-pretty"
            data-design-text-token="body-sm"
          >
            {message}
          </p>
        </div>
        <div className="w-full flex flex-col gap-md">
          {primaryHref && primaryLabel ? (
            <Link
              href={primaryHref}
              className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
            >
              <span data-design-text-token="label-md">{primaryLabel}</span>
            </Link>
          ) : null}
          {showRetry && orderId ? (
            <Link
              href={ROUTES.review(orderId)}
              className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
            >
              <span data-design-text-token="label-md">Try again</span>
            </Link>
          ) : null}
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
          <a
            href={`mailto:${SITE.supportEmail}`}
            className="py-sm text-center font-label text-label-md text-navy hover:underline"
          >
            <span data-design-text-token="label-md">Need help? Email {SITE.supportEmail}</span>
          </a>
        </div>
      </div>
    </main>
  );
}

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = normalizeOrderId(id);

  if (!isValidOrderId(orderId)) {
    return (
      <ReviewPageMessage
        title="We couldn't find that order"
        message="We couldn't find an order with those details. Please check your order link and try again."
        icon="search_off"
      />
    );
  }

  const access = await getOrderAccess(orderId);
  if (!access) {
    return (
      <PhoneVerificationForm
        orderId={orderId}
        title="Verify it's you"
        submitLabel="Continue to review"
      />
    );
  }

  let data;
  try {
    data = await getOrder({ order_id: orderId, phone: access.phone });
  } catch (error) {
    const notFound = error instanceof SheetsError && error.code === "NOT_FOUND";
    return (
      <ReviewPageMessage
        orderId={orderId}
        title={notFound ? "We couldn't find that order" : "We couldn't load this order"}
        message={
          notFound
            ? "We couldn't find an order with those details. Please check your order link and try again."
            : "Something went wrong while loading your order. Please check your connection and try again."
        }
        icon={notFound ? "search_off" : "wifi_off"}
        showRetry={!notFound}
      />
    );
  }

  if (data.order.status !== "delivered") {
    return (
      <ReviewPageMessage
        orderId={orderId}
        title="Your review opens after delivery"
        message="You can share your experience once your order is marked delivered. We'll send a WhatsApp reminder with your review link."
        tone="warning"
        icon="schedule"
        primaryHref={ROUTES.order(orderId)}
        primaryLabel="View order status"
      />
    );
  }

  if (data.reviewed) {
    return (
      <ReviewPageMessage
        orderId={orderId}
        title="You already reviewed this order"
        message="Thank you for sharing your experience with other buyers."
        tone="info"
        icon="reviews"
        primaryHref={ROUTES.order(orderId)}
        primaryLabel="Back to my order"
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-lg py-md flex items-center justify-between">
        <Link
          href={ROUTES.order(orderId)}
          aria-label="Back to your order"
          className="w-9 h-9 -ml-sm rounded-full flex items-center justify-center text-navy hover:bg-panel-grey transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            arrow_back
          </span>
        </Link>
        <span className="font-headline text-headline-sm text-navy" data-design-text-token="headline-sm">
          Review {orderId}
        </span>
        <span className="w-9" aria-hidden="true"></span>
      </header>

      <div className="px-lg py-2xl flex flex-col gap-xl flex-1">
        <ReviewExperience
          orderId={orderId}
          productName={SITE.productName}
          qty={data.order.qty}
        />
      </div>
    </main>
  );
}
