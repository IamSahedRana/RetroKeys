import Image from "next/image";
import type { StoreConfig } from "@/lib/config";
import type { GetOrderResponse } from "@/lib/types";
import { ASSETS } from "@/lib/assets";
import { SITE } from "@/lib/site";
import { CopyButton } from "@/components/order/CopyButton";
import { Timeline } from "@/components/order/Timeline";
import {
  buildSupportHref,
  computeDeliveryRange,
  formatMoney,
  formatTimestamp,
  resolveOrderView,
} from "@/lib/order-utils";

type PillTone = "success" | "info" | "warning" | "neutral";

const PILL_CLASSES: Record<PillTone, string> = {
  success: "bg-success-tint text-success",
  info: "bg-light-blue text-navy",
  warning: "bg-amber-tint text-amber",
  neutral: "bg-panel-grey text-on-surface-secondary border border-outline-variant",
};

function getStatusPill(data: GetOrderResponse): { label: string; tone: PillTone } {
  const view = resolveOrderView(data.order.status, data.payment.status);
  switch (view) {
    case "delivered":
      return { label: "Delivered", tone: "success" };
    case "shipped":
      return { label: "Shipped", tone: "info" };
    case "confirmed":
      return data.order.status === "packed"
        ? { label: "Packed", tone: "info" }
        : { label: "Payment verified", tone: "success" };
    case "verifying":
      return { label: "Verifying payment", tone: "warning" };
    case "mismatch":
      return { label: "Amount mismatch", tone: "warning" };
    case "not_found":
      return { label: "Payment not found", tone: "warning" };
    case "cancelled":
      return { label: "Cancelled", tone: "neutral" };
    case "refunded":
      return { label: "Refunded", tone: "success" };
    case "pay":
    default:
      return { label: "Payment pending", tone: "warning" };
  }
}

export function TrackResult({
  data,
  config,
}: {
  data: GetOrderResponse;
  config: StoreConfig;
}) {
  const orderId = data.order.order_id;
  const pill = getStatusPill(data);
  const estimatedRange = computeDeliveryRange(data.payment.verified_at, config.deliveryWindow);
  const deliveredDate = formatTimestamp(data.delivery?.delivered_date ?? "");
  const pickupDate = formatTimestamp(data.delivery?.pickup_date ?? "");
  const courier = data.delivery?.courier?.trim() || config.courierName.trim();
  const trackingCode = data.delivery?.tracking_code?.trim() || "";
  const consignmentId = data.delivery?.consignment_id?.trim() || "";
  const showShipment = Boolean(courier || trackingCode || consignmentId);
  const supportHref = buildSupportHref(
    config.whatsappNumber,
    `Hi RetroKeys, I need help tracking my order ${orderId}.`,
  );

  return (
    <section
      aria-label="Order tracking result"
      className="bg-surface border border-outline-variant rounded-md p-lg shadow-soft flex flex-col gap-lg"
    >
      <div className="flex items-center justify-between gap-md pb-md border-b border-outline-variant">
        <div className="flex items-center gap-md min-w-0">
          <div className="w-12 h-12 rounded-sm bg-panel-grey border border-outline-variant overflow-hidden shrink-0">
            <Image
              src={ASSETS.productThumb.src}
              alt={ASSETS.productThumb.alt}
              width={48}
              height={48}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className="font-title text-title-md text-navy tabular-nums break-all"
              data-design-text-token="title-md"
            >
              {orderId}
            </span>
            <span
              className="font-body text-caption-xs text-on-surface-secondary truncate"
              data-design-text-token="caption-xs"
            >
              {SITE.productName} × {data.order.qty} · {formatMoney(data.order.price_charged)}
            </span>
          </div>
        </div>
        <span
          className={`px-md py-xs rounded-full font-label text-label-sm shrink-0 ${PILL_CLASSES[pill.tone]}`}
          data-design-text-token="label-sm"
        >
          {pill.label}
        </span>
      </div>

      <Timeline
        orderStatus={data.order.status}
        paymentStatus={data.payment.status}
        trxId={data.payment.trx_id}
        createdAt={data.order.created_at}
        verifiedAt={data.payment.verified_at}
        delivery={data.delivery}
        courierName={config.courierName}
        estimatedRange={estimatedRange}
      />

      {showShipment ? (
        <section
          aria-label="Shipment tracking"
          className="bg-surface border border-outline-variant rounded-DEFAULT p-md flex flex-col gap-sm"
        >
          {courier ? (
            <div
              className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface"
              data-design-text-token="body-sm"
            >
              <span>Courier</span>
              <span className="font-semibold text-right">{courier}</span>
            </div>
          ) : null}
          {trackingCode ? (
            <div
              className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface"
              data-design-text-token="body-sm"
            >
              <span>Tracking code</span>
              <span className="inline-flex items-center gap-sm">
                <span className="font-semibold tabular-nums break-all text-right">{trackingCode}</span>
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
            <div
              className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface"
              data-design-text-token="body-sm"
            >
              <span>Consignment</span>
              <span className="font-semibold tabular-nums break-all text-right">{consignmentId}</span>
            </div>
          ) : null}
          {pickupDate ? (
            <div
              className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface"
              data-design-text-token="body-sm"
            >
              <span>Picked up</span>
              <span>{pickupDate}</span>
            </div>
          ) : null}
          {deliveredDate ? (
            <div
              className="flex items-center justify-between gap-sm font-body text-body-sm text-on-surface"
              data-design-text-token="body-sm"
            >
              <span>Delivered</span>
              <span>{deliveredDate}</span>
            </div>
          ) : null}
        </section>
      ) : null}

      {estimatedRange || deliveredDate ? (
        <div className="bg-light-blue border border-sky-blue rounded-DEFAULT p-md flex items-center gap-sm">
          <span className="material-symbols-outlined text-[20px] text-navy shrink-0" aria-hidden="true">
            {deliveredDate ? "check_circle" : "event_available"}
          </span>
          <div className="flex flex-col">
            <span
              className="font-body text-caption-xs text-on-light-blue"
              data-design-text-token="caption-xs"
            >
              {deliveredDate ? "Delivered on" : "Estimated delivery date"}
            </span>
            <span className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
              {deliveredDate || estimatedRange}
            </span>
          </div>
        </div>
      ) : null}

      {supportHref ? (
        <a
          href={supportHref}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-[48px] bg-surface hover:bg-success-tint border-2 border-success text-success rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chat
          </span>
          <span data-design-text-token="label-md">WhatsApp help</span>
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
    </section>
  );
}
