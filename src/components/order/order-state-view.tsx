import Link from "next/link";
import type { StoreConfig } from "@/lib/config";
import type { GetOrderResponse } from "@/lib/types";
import { SITE } from "@/lib/site";
import { ROUTES } from "@/lib/routes";
import { CopyButton } from "@/components/order/CopyButton";
import { Timeline } from "@/components/order/Timeline";
import { ResubmitTrxForm } from "@/components/order/resubmit-trx-form";
import {
  buildSupportHref,
  computeDeliveryRange,
  firstName,
  formatDeadline,
  formatMoney,
  formatTimestamp,
  resolveOrderView,
} from "@/lib/order-utils";

type Props = {
  data: GetOrderResponse;
  config: StoreConfig;
  phone?: string;
};

type PillTone = "success" | "info" | "warning" | "neutral";

const PILL_CLASSES: Record<PillTone, string> = {
  success: "bg-success-tint text-success",
  info: "bg-light-blue text-navy",
  warning: "bg-amber-tint text-amber",
  neutral: "bg-panel-grey text-on-surface-secondary border border-outline-variant",
};

function OrderCard({
  orderId,
  pillLabel,
  tone,
}: {
  orderId: string;
  pillLabel: string;
  tone: PillTone;
}) {
  return (
    <section
      aria-label="Order ID"
      className="bg-panel-grey border border-outline-variant rounded-md p-lg flex items-center justify-between gap-sm"
    >
      <div className="flex flex-col gap-xs min-w-0">
        <span className="font-title text-title-md text-navy tabular-nums break-all" data-design-text-token="title-md">
          Order {orderId}
        </span>
        <div className="flex items-center gap-sm">
          <span
            className={`px-md py-xs rounded-full font-label text-label-sm ${PILL_CLASSES[tone]}`}
            data-design-text-token="label-sm"
          >
            {pillLabel}
          </span>
        </div>
      </div>
      <CopyButton value={orderId} ariaLabel={`Copy order ID ${orderId}`} trackEvent="copy_order_id" />
    </section>
  );
}

function ReceiptCard({
  qty,
  price,
  trxId,
  verified,
}: {
  qty: number;
  price: number;
  trxId: string;
  verified: boolean;
}) {
  return (
    <section
      aria-label={verified ? "Receipt" : "Order summary"}
      className="bg-surface border border-outline-variant rounded-md p-lg flex flex-col gap-sm"
    >
      <h2 className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
        {verified ? "Receipt" : "Order summary"}
      </h2>
      <div
        className="flex items-center justify-between font-body text-body-sm text-on-surface tabular-nums"
        data-design-text-token="body-sm"
      >
        <span>
          {SITE.productName} × {qty}
        </span>
        <span className="font-semibold">{formatMoney(price)}</span>
      </div>
      <div
        className="flex items-center justify-between font-body text-body-sm text-on-surface-secondary tabular-nums"
        data-design-text-token="body-sm"
      >
        <span>Delivery</span>
        <span>৳0 (included)</span>
      </div>
      <div className="border-t border-outline-variant pt-sm mt-xs flex items-center justify-between gap-sm">
        <span className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
          {verified ? `Paid via bKash ${formatMoney(price)}` : "Payment submitted"}
        </span>
        {trxId ? (
          <span
            className="font-body text-caption-xs text-on-surface-secondary tabular-nums break-all text-right"
            data-design-text-token="caption-xs"
          >
            TrxID {trxId}
          </span>
        ) : null}
      </div>
    </section>
  );
}

function NextStepsCard() {
  return (
    <section
      aria-label="What happens next"
      className="bg-panel-grey border border-outline-variant rounded-md p-lg flex flex-col gap-md"
    >
      <h2 className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
        What happens next
      </h2>
      <ul className="flex flex-col gap-md">
        <li className="flex items-start gap-sm">
          <span className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5" aria-hidden="true">
            inventory_2
          </span>
          <span className="font-body text-body-sm text-on-panel-grey leading-snug" data-design-text-token="body-sm">
            We pack your order within 24–48 hours after payment is verified
          </span>
        </li>
        <li className="flex items-start gap-sm">
          <span className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5" aria-hidden="true">
            local_shipping
          </span>
          <span className="font-body text-body-sm text-on-panel-grey leading-snug" data-design-text-token="body-sm">
            Courier picks up and you get tracking updates on WhatsApp
          </span>
        </li>
        <li className="flex items-start gap-sm">
          <span className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5" aria-hidden="true">
            verified
          </span>
          <span className="font-body text-body-sm text-on-panel-grey leading-snug" data-design-text-token="body-sm">
            Check the product when it arrives; 7-day replacement if faulty
          </span>
        </li>
      </ul>
    </section>
  );
}

function Actions({
  orderId,
  supportHref,
  refreshLabel = "Refresh status",
}: {
  orderId: string;
  supportHref: string | null;
  refreshLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-md pt-xs">
      <a
        href={ROUTES.order(orderId)}
        className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
      >
        <span data-design-text-token="label-md">{refreshLabel}</span>
      </a>
      <Link
        href={ROUTES.home}
        className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
      >
        <span data-design-text-token="label-md">Continue shopping</span>
      </Link>
      {supportHref ? (
        <a
          href={supportHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-sm text-center font-label text-label-md text-success hover:underline"
        >
          <span data-design-text-token="label-md">Need help? WhatsApp us</span>
        </a>
      ) : (
        <a
          href={`mailto:${SITE.supportEmail}`}
          className="py-sm text-center font-label text-label-md text-navy hover:underline"
        >
          <span data-design-text-token="label-md">Need help? Email {SITE.supportEmail}</span>
        </a>
      )}
    </div>
  );
}

function StatusHeader({ orderId }: { orderId: string }) {
  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-lg py-md flex items-center justify-between">
      <Link
        href={ROUTES.home}
        aria-label="Back to product page"
        className="w-11 h-11 -ml-sm rounded-full flex items-center justify-center text-navy hover:bg-panel-grey transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
          arrow_back
        </span>
      </Link>
      <span className="font-headline text-headline-sm text-navy" data-design-text-token="headline-sm">
        Order {orderId}
      </span>
      <span className="w-11" aria-hidden="true"></span>
    </header>
  );
}

function ConfettiCheck({ tone = "success" }: { tone?: "success" | "warning" | "info" }) {
  const circle =
    tone === "success"
      ? "bg-success-tint border-success/20 text-success"
      : tone === "warning"
        ? "bg-amber-tint border-amber/20 text-amber"
        : "bg-light-blue border-sky-blue/40 text-navy";
  const icon = tone === "success" ? "check_circle" : tone === "warning" ? "warning" : "hourglass_top";

  return (
    <div className="relative w-28 h-24 flex items-center justify-center">
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 112 96"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="16" cy="22" r="3" fill="#29A9E0"></circle>
        <circle cx="96" cy="20" r="3.5" fill="#FFC107"></circle>
        <circle cx="12" cy="68" r="2.5" fill="#E2136E"></circle>
        <circle cx="100" cy="64" r="3" fill="#166534"></circle>
        <rect x="24" y="8" width="6" height="3" rx="1.5" transform="rotate(-25 24 8)" fill="#FFC107"></rect>
        <rect x="82" y="10" width="6" height="3" rx="1.5" transform="rotate(30 82 10)" fill="#29A9E0"></rect>
        <rect x="18" y="78" width="6" height="3" rx="1.5" transform="rotate(20 18 78)" fill="#166534"></rect>
        <rect x="88" y="76" width="6" height="3" rx="1.5" transform="rotate(-35 88 76)" fill="#E2136E"></rect>
      </svg>
      <div className={`w-20 h-20 rounded-full border flex items-center justify-center relative z-10 ${circle}`}>
        <span
          className="material-symbols-outlined text-[42px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </div>
  );
}

export function OrderStateView({ data, config, phone = "" }: Props) {
  const view = resolveOrderView(data.order.status, data.payment.status);
  if (view === "pay") {
    return null;
  }

  const orderId = data.order.order_id;
  const trxId = data.payment.trx_id.trim();
  const amountExpected =
    data.payment.amount_expected > 0 ? data.payment.amount_expected : data.order.price_charged;
  const estimatedRange = computeDeliveryRange(data.payment.verified_at, config.deliveryWindow);
  const supportHref = buildSupportHref(
    config.whatsappNumber,
    `Hi RetroKeys, I need help with my order ${orderId}.`,
  );

  if (view === "mismatch") {
    const received = data.payment.amount_received;
    const due = data.payment.amount_due;
    const canResubmit = due > 0 && Boolean(config.bkashNumber);

    return (
      <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
        <StatusHeader orderId={orderId} />
        <div className="px-lg py-2xl flex flex-col gap-xl flex-1">
          <section aria-label="Amount mismatch issue" className="flex flex-col items-center text-center gap-md pt-sm">
            <ConfettiCheck tone="warning" />
            <div className="flex flex-col gap-sm">
              <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
                Amount mismatch
              </h1>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
                We received{" "}
                <strong className="font-semibold text-on-surface tabular-nums">{formatMoney(received)}</strong>{" "}
                but the order total is{" "}
                <strong className="font-semibold text-on-surface tabular-nums">{formatMoney(amountExpected)}</strong>.{" "}
                {due > 0 ? (
                  <>
                    Send the remaining{" "}
                    <strong className="font-semibold text-on-surface tabular-nums">{formatMoney(due)}</strong>
                    {config.bkashNumber ? (
                      <>
                        {" "}
                        to <strong className="font-semibold text-navy tabular-nums">{config.bkashNumber}</strong>
                      </>
                    ) : null}{" "}
                    and submit the new TrxID.
                  </>
                ) : (
                  <>Please contact {supportHref ? "WhatsApp support" : `us at ${SITE.supportEmail}`} to finish this order.</>
                )}
              </p>
            </div>
          </section>

          {canResubmit ? (
            <ResubmitTrxForm
              orderId={orderId}
              defaultPayerNumber={phone}
              trxHelper={`8–12 characters, from your ${formatMoney(due)} bKash SMS`}
              supportHref={supportHref}
            />
          ) : (
            <div className="flex flex-col gap-md">
              <div className="bg-panel-grey border border-outline-variant rounded-DEFAULT p-md flex items-start gap-sm">
                <span className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5" aria-hidden="true">
                  support_agent
                </span>
                <p className="font-body text-body-sm text-on-panel-grey leading-snug" data-design-text-token="body-sm">
                  Please contact support and we will help you complete or adjust this payment.
                </p>
              </div>
              {supportHref ? (
                <a
                  href={supportHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                    chat
                  </span>
                  <span data-design-text-token="label-md">WhatsApp support</span>
                </a>
              ) : (
                <a
                  href={`mailto:${SITE.supportEmail}`}
                  className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    mail
                  </span>
                  <span data-design-text-token="label-md">Email support</span>
                </a>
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
          )}
        </div>
      </main>
    );
  }

  if (view === "not_found") {
    const deadline = formatDeadline(data.payment.pay_deadline);
    return (
      <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
        <StatusHeader orderId={orderId} />
        <div className="px-lg py-2xl flex flex-col gap-xl flex-1">
          <section aria-label="Payment verification issue" className="flex flex-col items-center text-center gap-md pt-sm">
            <ConfettiCheck tone="warning" />
            <div className="flex flex-col gap-sm">
              <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
                We couldn&apos;t verify your payment
              </h1>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
                {trxId ? (
                  <>
                    The TrxID{" "}
                    <strong className="font-semibold text-on-surface tabular-nums">{trxId}</strong> didn&apos;t match
                    our bKash records. Please check and resubmit
                  </>
                ) : (
                  <>We couldn&apos;t find this payment in our bKash records. Please check and resubmit</>
                )}
                {deadline ? (
                  <>
                    {" "}
                    before{" "}
                    <strong className="font-semibold text-on-surface">{deadline}</strong> or your preorder will be
                    cancelled.
                  </>
                ) : (
                  "."
                )}
              </p>
            </div>
          </section>

          <ResubmitTrxForm
            orderId={orderId}
            defaultPayerNumber={phone}
            supportHref={supportHref}
          />
        </div>
      </main>
    );
  }

  if (view === "cancelled" || view === "refunded") {
    const refunded = view === "refunded";
    return (
      <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col">
        <StatusHeader orderId={orderId} />
        <div className="px-lg py-2xl flex flex-col gap-xl flex-1">
          <section aria-label={refunded ? "Refund complete" : "Order cancelled"} className="flex flex-col items-center text-center gap-md pt-sm">
            <ConfettiCheck tone={refunded ? "success" : "warning"} />
            <div className="flex flex-col gap-sm">
              <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
                {refunded ? "Your payment was refunded" : "This order was cancelled"}
              </h1>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
                {refunded
                  ? `${formatMoney(amountExpected)} is being returned to your bKash. It may take a little time to appear depending on bKash.`
                  : "This preorder is no longer active. If you already paid and need help, please contact support."}
              </p>
            </div>
          </section>

          <OrderCard orderId={orderId} pillLabel={refunded ? "Refunded" : "Cancelled"} tone={refunded ? "success" : "neutral"} />

          <Timeline
            orderStatus={data.order.status}
            paymentStatus={data.payment.status}
            trxId={trxId}
            createdAt={data.order.created_at}
            verifiedAt={data.payment.verified_at}
            delivery={data.delivery}
            courierName={config.courierName}
          />

          <Actions orderId={orderId} supportHref={supportHref} refreshLabel="Refresh status" />
        </div>
      </main>
    );
  }

  if (view === "verifying") {
    return (
      <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col px-lg py-2xl gap-lg">
        <header className="flex flex-col items-center text-center gap-md pt-sm">
          <ConfettiCheck tone="success" />
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-navy" data-design-text-token="headline-lg">
              Order successfully received
            </h1>
            <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
              Thank you, {firstName(data.order.name)}. We&apos;ve received your order and payment details. You can track your order status anytime.
            </p>
          </div>
        </header>

        <OrderCard orderId={orderId} pillLabel="Received" tone="success" />

        <ReceiptCard qty={data.order.qty} price={amountExpected} trxId={trxId} verified={false} />

        <NextStepsCard />

        <div className="flex flex-col gap-md pt-xs">
          <Link
            href={ROUTES.trackWithId(orderId)}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Track order</span>
          </Link>
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
          {supportHref ? (
            <a
              href={supportHref}
              target="_blank"
              rel="noopener noreferrer"
              className="py-sm text-center font-label text-label-md text-success hover:underline"
            >
              <span data-design-text-token="label-md">Need help? WhatsApp us</span>
            </a>
          ) : (
            <a
              href={`mailto:${SITE.supportEmail}`}
              className="py-sm text-center font-label text-label-md text-navy hover:underline"
            >
              <span data-design-text-token="label-md">Need help? Email {SITE.supportEmail}</span>
            </a>
          )}
        </div>
      </main>
    );
  }

  const delivered = view === "delivered";
  const shipped = view === "shipped";
  const deliveredDate = formatTimestamp(data.delivery?.delivered_date ?? "");
  const pickupDate = formatTimestamp(data.delivery?.pickup_date ?? "");
  const courier = data.delivery?.courier?.trim() || config.courierName.trim();
  const trackingCode = data.delivery?.tracking_code?.trim() || "";
  const consignmentId = data.delivery?.consignment_id?.trim() || "";

  const headline = delivered ? "Order delivered!" : shipped ? "Your order is on the way" : "Payment confirmed!";
  const subtitle = delivered
    ? `Hope you love it, ${firstName(data.order.name)}.`
    : shipped
      ? `Good news, ${firstName(data.order.name)}. Your order has been handed to the courier.`
      : `Thank you, ${firstName(data.order.name)}. Your ${SITE.productName} is reserved.`;

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-screen flex flex-col px-lg py-2xl gap-lg">
      <header className="flex flex-col items-center text-center gap-md pt-sm">
        <ConfettiCheck tone="success" />
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-navy inline-flex items-center justify-center gap-xs" data-design-text-token="headline-lg">
            <span>{headline}</span>
            <span
              className="material-symbols-outlined text-[26px] text-amber"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              {delivered ? "favorite" : "celebration"}
            </span>
          </h1>
          <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
            {subtitle}
          </p>
        </div>
      </header>

      <OrderCard
        orderId={orderId}
        pillLabel={delivered ? "Delivered" : shipped ? "Shipped" : "Confirmed"}
        tone={delivered ? "success" : shipped ? "info" : "success"}
      />

      <section aria-label="Estimated delivery" className="bg-light-blue border border-sky-blue rounded-md p-lg flex items-center gap-md">
        <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[22px] text-navy" aria-hidden="true">
            {delivered ? "check_circle" : "local_shipping"}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-body text-body-sm text-on-light-blue" data-design-text-token="body-sm">
            {delivered
              ? deliveredDate
                ? `Delivered on ${deliveredDate}`
                : "Delivered to your doorstep"
              : `Estimated delivery: ${config.deliveryWindow}`}
          </span>
          {!delivered ? (
            <span className="font-title text-title-md text-navy" data-design-text-token="title-md">
              {estimatedRange ?? "Dates will appear after payment verification"}
            </span>
          ) : null}
        </div>
      </section>

      {(shipped || delivered) && (
        <section aria-label="Shipment tracking" className="bg-surface border border-outline-variant rounded-md p-lg flex flex-col gap-sm shadow-soft">
          <h2 className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
            Shipment tracking
          </h2>
          {courier ? (
            <div className="flex items-center justify-between font-body text-body-sm text-on-surface" data-design-text-token="body-sm">
              <span>Courier</span>
              <span className="font-semibold">{courier}</span>
            </div>
          ) : null}
          {trackingCode ? (
            <div className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface" data-design-text-token="body-sm">
              <span>Tracking code</span>
              <span className="inline-flex items-center gap-sm">
                <span className="font-semibold tabular-nums">{trackingCode}</span>
                <CopyButton
                  value={trackingCode}
                  label="Copy"
                  ariaLabel={`Copy tracking code ${trackingCode}`}
                  className="px-sm py-1 rounded-sm border border-outline text-navy font-label text-caption-xs flex items-center gap-xs shrink-0 bg-surface hover:bg-panel-grey transition-colors duration-state-change"
                  iconClassName="material-symbols-outlined text-[13px]"
                />
              </span>
            </div>
          ) : null}
          {consignmentId ? (
            <div className="flex items-center justify-between font-body text-body-sm text-on-surface" data-design-text-token="body-sm">
              <span>Consignment</span>
              <span className="font-semibold tabular-nums break-all text-right">{consignmentId}</span>
            </div>
          ) : null}
          {pickupDate ? (
            <div className="flex items-center justify-between font-body text-body-sm text-on-surface" data-design-text-token="body-sm">
              <span>Picked up</span>
              <span>{pickupDate}</span>
            </div>
          ) : null}
          {deliveredDate ? (
            <div className="flex items-center justify-between font-body text-body-sm text-on-surface" data-design-text-token="body-sm">
              <span>Delivered</span>
              <span>{deliveredDate}</span>
            </div>
          ) : null}
          {!courier && !trackingCode && !consignmentId ? (
            <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
              Tracking details will appear here once the courier picks up your parcel.
            </p>
          ) : null}
        </section>
      )}

      <Timeline
        orderStatus={data.order.status}
        paymentStatus={data.payment.status}
        trxId={trxId}
        createdAt={data.order.created_at}
        verifiedAt={data.payment.verified_at}
        delivery={data.delivery}
        courierName={config.courierName}
        estimatedRange={estimatedRange}
      />

      <ReceiptCard qty={data.order.qty} price={amountExpected} trxId={trxId} verified />

      {delivered ? (
        data.reviewed ? (
          <section
            aria-label="Review submitted"
            className="bg-success-tint border border-success/20 rounded-md p-lg flex items-center gap-sm"
          >
            <span
              className="material-symbols-outlined text-[22px] text-success shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              reviews
            </span>
            <p className="font-body text-body-sm text-on-surface leading-snug" data-design-text-token="body-sm">
              Thanks for reviewing your order. Your feedback helps other buyers.
            </p>
          </section>
        ) : (
          <Link
            href={ROUTES.review(orderId)}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              rate_review
            </span>
            <span data-design-text-token="label-md">Write a review</span>
          </Link>
        )
      ) : null}

      <NextStepsCard />

      <Actions orderId={orderId} supportHref={supportHref} />
    </main>
  );
}

