import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrderAccess } from "@/lib/auth";
import { getStoreConfig } from "@/lib/config";
import { SheetsError } from "@/lib/errors";
import { getOrder } from "@/lib/sheets";
import { isValidOrderId, normalizeOrderId } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";
import {
  buildSupportHref,
  formatDeadline,
  formatMoney,
  isPayable,
} from "@/lib/order-utils";
import { CopyButton } from "@/components/order/CopyButton";
import { InAppHint } from "@/components/order/in-app-hint";
import { PaymentForm } from "@/components/order/payment-form";
import { PhoneVerificationForm } from "@/components/order/phone-verification-form";
import { ShareOrderLink } from "@/components/order/share-order-link";
import { PaymentPageTracker } from "@/components/track/payment-page-tracker";

export const instant = false;

export const metadata: Metadata = {
  title: "Payment - RetroKeys",
  description: "Pay for your RetroKeys preorder with bKash.",
};

function FriendlyMessage({
  title,
  message,
  orderId,
}: {
  title: string;
  message: string;
  orderId?: string;
}) {
  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
      <div className="px-lg py-2xl flex flex-col gap-xl flex-1 items-center justify-center text-center">
        <div className="w-20 h-20 rounded-full bg-panel-grey border border-outline-variant flex items-center justify-center">
          <span className="material-symbols-outlined text-[38px] text-navy" aria-hidden="true">
            search_off
          </span>
        </div>
        <div className="flex flex-col gap-sm">
          <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
            {title}
          </h1>
          <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
            {message}
          </p>
        </div>
        <div className="w-full flex flex-col gap-md">
          {orderId ? (
            <a
              href={ROUTES.orderPay(orderId)}
              className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
            >
              <span data-design-text-token="label-md">Try again</span>
            </a>
          ) : null}
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default async function OrderPayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = normalizeOrderId(id);

  if (!isValidOrderId(orderId)) {
    return (
      <FriendlyMessage
        title="We couldn't find that order"
        message="We couldn't find an order with those details. Please check your order link and try again."
      />
    );
  }

  const access = await getOrderAccess(orderId);
  if (!access) {
    return <PhoneVerificationForm orderId={orderId} />;
  }

  let data;
  try {
    data = await getOrder({ order_id: orderId, phone: access.phone });
  } catch (error) {
    const notFound = error instanceof SheetsError && error.code === "NOT_FOUND";
    return (
      <FriendlyMessage
        title={notFound ? "We couldn't find that order" : "We couldn't load your order"}
        message={
          notFound
            ? "We couldn't find an order with those details. Please check your order link and try again."
            : "Something went wrong while loading your order. Please check your connection and try again."
        }
        orderId={orderId}
      />
    );
  }

  if (!isPayable(data.order.status, data.payment.status)) {
    redirect(ROUTES.order(orderId));
  }

  let config: Awaited<ReturnType<typeof getStoreConfig>>;
  try {
    config = await getStoreConfig();
  } catch {
    config = {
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
  }
  const amount =
    data.payment.amount_expected > 0 ? data.payment.amount_expected : data.order.price_charged;
  const deadline = formatDeadline(data.payment.pay_deadline);
  const supportHref = buildSupportHref(
    config.whatsappNumber,
    `Hi RetroKeys, I need help paying for my order ${orderId}.`,
  );

  if (!config.bkashNumber) {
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
            Payment
          </span>
          <span className="w-9" aria-hidden="true"></span>
        </header>
        <div className="px-lg py-2xl flex flex-col gap-xl flex-1 items-center justify-center text-center">
          <div className="w-20 h-20 rounded-full bg-amber-tint border border-amber/20 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-[38px] text-amber"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              schedule
            </span>
          </div>
          <div className="flex flex-col gap-sm">
            <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
              Payment details aren&apos;t available
            </h1>
            <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
              We&apos;re updating our bKash payment details. Please contact support to complete your order.
            </p>
          </div>
          <div className="w-full flex flex-col gap-md">
            {supportHref ? (
              <a
                href={supportHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  chat
                </span>
                <span data-design-text-token="label-md">WhatsApp support</span>
              </a>
            ) : (
              <a
                href={`mailto:${SITE.supportEmail}`}
                className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  mail
                </span>
                <span data-design-text-token="label-md">Email support</span>
              </a>
            )}
            <a
              href={ROUTES.order(orderId)}
              className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
            >
              <span data-design-text-token="label-md">Back to my order</span>
            </a>
            <Link
              href={ROUTES.home}
              className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
            >
              <span data-design-text-token="label-md">Continue shopping</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col pb-[96px]">
      <PaymentPageTracker orderId={orderId} />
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
            Payment
          </h1>
          <span className="w-9" aria-hidden="true"></span>
        </div>

        <nav aria-label="Checkout steps" className="flex items-center justify-center gap-md">
          <div className="flex items-center gap-xs">
            <span className="w-6 h-6 rounded-full bg-success-tint text-success font-label text-label-sm flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[15px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check
              </span>
            </span>
            <span className="font-label text-label-md text-success" data-design-text-token="label-md">
              Details
            </span>
          </div>
          <div className="w-8 border-t-2 border-success"></div>
          <div className="flex items-center gap-xs">
            <span className="w-6 h-6 rounded-full bg-navy text-on-navy font-label text-label-sm flex items-center justify-center">
              2
            </span>
            <span className="font-label text-label-md text-navy" data-design-text-token="label-md">
              Payment
            </span>
          </div>
        </nav>
      </header>

      <div className="px-lg pt-lg flex flex-col gap-lg flex-1">
        <InAppHint />

        <section
          aria-label="Amount to pay"
          className="bg-panel-grey border border-outline-variant rounded-md py-xl px-lg flex flex-col items-center text-center gap-xs"
        >
          <span className="font-label text-label-md text-on-surface-secondary" data-design-text-token="label-md">
            Amount to pay
          </span>
          <span className="font-display text-display-hero text-navy tabular-nums" data-design-text-token="display-hero">
            {formatMoney(amount)}
          </span>
          <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
            Full preorder payment - delivery included
          </span>
        </section>

        <section aria-label="Payment method" className="flex flex-col gap-sm">
          <h2 className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">
            Payment method
          </h2>
          <div className="border-2 border-bkash-pink bg-bkash-tint rounded-DEFAULT p-md flex items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <div
                className="w-10 h-10 rounded-DEFAULT bg-surface border border-bkash-pink/20 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12.2 3L6.4 10.6L11.8 11.4L12.2 3Z" fill="#E2136E"></path>
                  <path d="M12.6 3.5L12.2 11.4L18.4 8.2L12.6 3.5Z" fill="#E2136E" fillOpacity="0.82"></path>
                  <path d="M6.4 11.2L3.5 16.5L11.2 15.2L11.8 12L6.4 11.2Z" fill="#E2136E" fillOpacity="0.9"></path>
                  <path d="M12.3 12L11.6 15.8L16.5 20.5L19.6 14.2L12.3 12Z" fill="#E2136E"></path>
                </svg>
              </div>
              <span className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                bKash
              </span>
            </div>
            <span
              className="w-5 h-5 rounded-full border-2 border-bkash-pink flex items-center justify-center shrink-0"
              role="radio"
              aria-checked="true"
              aria-label="bKash selected"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-bkash-pink"></span>
            </span>
          </div>
          <p className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
            Currently we accept bKash only.
          </p>
        </section>

        <section
          aria-label="How to pay"
          className="bg-surface border border-outline-variant rounded-md p-lg flex flex-col gap-md shadow-soft"
        >
          <h2 className="font-title text-title-md text-navy" data-design-text-token="title-md">
            How to pay
          </h2>
          <ol className="flex flex-col gap-md">
            <li className="flex items-start gap-md">
              <span className="w-6 h-6 rounded-full bg-bkash-pink text-surface font-label text-label-sm flex items-center justify-center shrink-0">
                1
              </span>
              <span className="font-body text-body-sm text-on-surface pt-0.5" data-design-text-token="body-sm">
                Open your bKash app or dial <strong className="font-semibold text-navy">*247#</strong>
              </span>
            </li>
            <li className="flex items-start gap-md">
              <span className="w-6 h-6 rounded-full bg-bkash-pink text-surface font-label text-label-sm flex items-center justify-center shrink-0">
                2
              </span>
              <span className="font-body text-body-sm text-on-surface pt-0.5" data-design-text-token="body-sm">
                Choose <strong className="font-semibold text-navy">&ldquo;Send Money&rdquo;</strong>
              </span>
            </li>
            <li className="flex items-start gap-md">
              <span className="w-6 h-6 rounded-full bg-bkash-pink text-surface font-label text-label-sm flex items-center justify-center shrink-0">
                3
              </span>
              <div className="flex flex-col gap-sm flex-1 min-w-0">
                <span className="font-body text-body-sm text-on-surface pt-0.5" data-design-text-token="body-sm">
                  Send exactly{" "}
                  <strong className="font-semibold text-navy tabular-nums">{formatMoney(amount)}</strong> to our
                  number:
                </span>
                <div className="bg-panel-grey border border-outline-variant rounded-DEFAULT p-md flex items-center justify-between gap-sm">
                  <div className="flex flex-col min-w-0">
                    <span
                      className="font-title text-title-md text-navy tabular-nums tracking-wide break-all"
                      data-design-text-token="title-md"
                    >
                      {config.bkashNumber}
                    </span>
                    <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
                      Personal - RetroKeys
                    </span>
                  </div>
                  <CopyButton value={config.bkashNumber} ariaLabel="Copy bKash number" trackEvent="copy_bkash_number" />
                </div>
              </div>
            </li>
            <li className="flex items-start gap-md">
              <span className="w-6 h-6 rounded-full bg-bkash-pink text-surface font-label text-label-sm flex items-center justify-center shrink-0">
                4
              </span>
              <span className="font-body text-body-sm text-on-surface pt-0.5" data-design-text-token="body-sm">
                Use reference: your mobile number
              </span>
            </li>
            <li className="flex items-start gap-md">
              <span className="w-6 h-6 rounded-full bg-bkash-pink text-surface font-label text-label-sm flex items-center justify-center shrink-0">
                5
              </span>
              <span className="font-body text-body-sm text-on-surface pt-0.5" data-design-text-token="body-sm">
                Copy the Transaction ID (TrxID) from the bKash SMS
              </span>
            </li>
          </ol>
        </section>

        <section
          aria-label="Your order ID"
          className="bg-panel-grey border border-outline-variant rounded-md p-lg flex flex-col gap-md"
        >
          <span className="font-label text-label-md text-on-surface-secondary" data-design-text-token="label-md">
            Your order ID
          </span>
          <span
            className="font-headline text-headline-md text-navy tabular-nums break-all"
            data-design-text-token="headline-md"
          >
            {orderId}
          </span>
          <div className="flex flex-col gap-sm">
            <CopyButton
              value={orderId}
              label="Copy order ID"
              ariaLabel={`Copy order ID ${orderId}`}
              trackEvent="copy_order_id"
              className="w-full h-[44px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
              iconClassName="material-symbols-outlined text-[16px]"
            />
            <ShareOrderLink orderId={orderId} />
          </div>
          {deadline ? (
            <div className="bg-amber-tint border border-amber/20 rounded-DEFAULT p-md flex items-start gap-sm">
              <span
                className="material-symbols-outlined text-[20px] text-amber shrink-0 mt-0.5"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                schedule
              </span>
              <p className="font-body text-body-sm text-on-surface leading-snug" data-design-text-token="body-sm">
                Please submit your TrxID before <strong className="font-semibold">{deadline}</strong>.
              </p>
            </div>
          ) : null}
        </section>

        <PaymentForm
          orderId={orderId}
          defaultPayerNumber={access.phone}
          deliveryWindow={config.deliveryWindow}
        />

        <div className="bg-panel-grey border border-outline-variant rounded-DEFAULT p-md flex items-start gap-sm">
          <span
            className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            verified_user
          </span>
          <p className="font-body text-body-sm text-on-panel-grey leading-snug" data-design-text-token="body-sm">
            If we can&apos;t deliver, your {formatMoney(amount)} is refunded to your bKash in full.
          </p>
        </div>
      </div>
    </main>
  );
}

