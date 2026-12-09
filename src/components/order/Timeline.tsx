import { CopyButton } from "@/components/order/CopyButton";
import { formatTimestamp } from "@/lib/order-utils";
import type { Delivery, OrderStatus, PaymentStatus } from "@/lib/types";

type TimelineProps = {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  trxId?: string;
  createdAt?: string;
  verifiedAt?: string;
  delivery?: Delivery;
  courierName?: string;
  estimatedRange?: string | null;
};

type StepState = "done" | "active" | "attention" | "upcoming";

type Step = {
  key: string;
  title: string;
  description: string;
  timestamp: string;
};

function paymentDescription(paymentStatus: PaymentStatus, trxId: string): string {
  switch (paymentStatus) {
    case "verified":
      return trxId ? `bKash TrxID ${trxId} matched` : "Payment matched";
    case "pending":
      return "TrxID received — verifying with bKash";
    case "mismatch":
      return "Amount did not match — action needed";
    case "not_found":
      return "TrxID not found — please resubmit";
    case "none":
    default:
      return "Awaiting your bKash TrxID";
  }
}

function getProgress(
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
): { doneThrough: number; activeIndex: number; attentionIndex: number } {
  switch (orderStatus) {
    case "delivered":
      return { doneThrough: 4, activeIndex: -1, attentionIndex: -1 };
    case "shipped":
      return { doneThrough: 3, activeIndex: 4, attentionIndex: -1 };
    case "packed":
      return { doneThrough: 2, activeIndex: 3, attentionIndex: -1 };
    case "verified":
      return { doneThrough: 1, activeIndex: 2, attentionIndex: -1 };
    case "mismatch":
    case "not_found":
      return { doneThrough: 0, activeIndex: -1, attentionIndex: 1 };
    case "cancelled":
    case "refunded":
      return { doneThrough: 0, activeIndex: -1, attentionIndex: -1 };
    case "payment_pending":
    default:
      if (paymentStatus === "verified") {
        return { doneThrough: 1, activeIndex: 2, attentionIndex: -1 };
      }
      if (paymentStatus === "mismatch") {
        return { doneThrough: 0, activeIndex: -1, attentionIndex: 1 };
      }
      if (paymentStatus === "not_found") {
        return { doneThrough: 0, activeIndex: -1, attentionIndex: 1 };
      }
      return { doneThrough: 0, activeIndex: 1, attentionIndex: -1 };
  }
}

function StepNode({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <span className="w-6 h-6 rounded-full bg-success-tint text-success flex items-center justify-center shrink-0 z-10">
        <span
          className="material-symbols-outlined text-[15px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          check
        </span>
      </span>
    );
  }
  if (state === "attention") {
    return (
      <span className="w-6 h-6 rounded-full bg-amber-tint text-amber flex items-center justify-center shrink-0 z-10">
        <span
          className="material-symbols-outlined text-[15px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          warning
        </span>
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="w-6 h-6 rounded-full bg-light-blue flex items-center justify-center shrink-0 relative z-10">
        <span
          className="w-3 h-3 rounded-full bg-sky-blue animate-ping absolute opacity-75"
          aria-hidden="true"
        ></span>
        <span className="w-3 h-3 rounded-full bg-sky-blue relative" aria-hidden="true"></span>
      </span>
    );
  }
  return (
    <span className="w-6 h-6 rounded-full bg-panel-grey border border-outline-variant flex items-center justify-center shrink-0 z-10">
      <span className="w-2 h-2 rounded-full bg-outline" aria-hidden="true"></span>
    </span>
  );
}

function stepTextClass(state: StepState): string {
  if (state === "done") return "text-success";
  if (state === "attention") return "text-amber";
  if (state === "active") return "text-navy";
  return "text-on-surface-secondary";
}

function stepTitleClass(state: StepState): string {
  return state === "upcoming" ? "font-label text-label-md" : "font-title text-title-sm";
}

export function Timeline({
  orderStatus,
  paymentStatus,
  trxId = "",
  createdAt = "",
  verifiedAt = "",
  delivery = null,
  courierName = "",
  estimatedRange = null,
}: TimelineProps) {
  const isTerminal = orderStatus === "cancelled" || orderStatus === "refunded";
  const { doneThrough, activeIndex, attentionIndex } = getProgress(orderStatus, paymentStatus);
  const courier = delivery?.courier?.trim() || courierName.trim();
  const trackingCode = delivery?.tracking_code?.trim() || "";
  const pickupDate = formatTimestamp(delivery?.pickup_date ?? "");
  const deliveredDate = formatTimestamp(delivery?.delivered_date ?? "");

  const shippedDescription = courier
    ? `${courier}${trackingCode ? " — tracking sent on WhatsApp" : ""}`
    : "Courier pickup & WhatsApp tracking updates";

  const deliveredDescription = deliveredDate
    ? "Delivered to your doorstep"
    : estimatedRange
      ? `Est. ${estimatedRange}`
      : "Delivery scheduled";

  const steps: Step[] = [
    {
      key: "placed",
      title: "Order placed",
      description: "Instant reservation confirmed",
      timestamp: formatTimestamp(createdAt),
    },
    {
      key: "verified",
      title: "Payment verified",
      description: paymentDescription(paymentStatus, trxId),
      timestamp: formatTimestamp(verifiedAt),
    },
    {
      key: "packed",
      title: "Packed",
      description: "Packed within 24–48 hours after payment is verified",
      timestamp: "",
    },
    {
      key: "shipped",
      title: "Shipped",
      description: shippedDescription,
      timestamp: pickupDate,
    },
    {
      key: "delivered",
      title: "Delivered",
      description: deliveredDescription,
      timestamp: deliveredDate,
    },
  ];

  return (
    <section
      aria-label="Order progress"
      className="bg-surface border border-outline-variant rounded-md p-lg shadow-soft flex flex-col gap-md"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-sm text-navy" data-design-text-token="title-sm">
          Order progress
        </h2>
        <span
          className="px-sm py-0.5 rounded-full bg-light-blue text-navy font-label text-label-sm"
          data-design-text-token="label-sm"
        >
          Priority Dispatch
        </span>
      </div>

      <ol className="flex flex-col">
        {isTerminal ? (
          <>
            <li className="flex items-start gap-md pb-lg relative">
              <StepNode state="done" />
              <div
                className="w-0.5 bg-success/30 absolute left-3 -translate-x-1/2 top-6 bottom-0"
                aria-hidden="true"
              ></div>
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-success" data-design-text-token="title-sm">
                  Order placed
                </span>
                <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
                  Instant reservation confirmed
                  {createdAt ? ` · ${formatTimestamp(createdAt)}` : ""}
                </span>
              </div>
            </li>
            <li className="flex items-start gap-md relative">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10 ${
                  orderStatus === "cancelled" ? "bg-panel-grey text-on-surface-secondary" : "bg-success-tint text-success"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {orderStatus === "cancelled" ? "cancel" : "currency_exchange"}
                </span>
              </span>
              <div className="flex flex-col">
                <span
                  className={`font-title text-title-sm ${
                    orderStatus === "cancelled" ? "text-on-surface-secondary" : "text-success"
                  }`}
                  data-design-text-token="title-sm"
                >
                  {orderStatus === "cancelled" ? "Order cancelled" : "Payment refunded"}
                </span>
                <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
                  {orderStatus === "cancelled"
                    ? "This order is no longer active"
                    : "Your payment was returned to your bKash"}
                </span>
              </div>
            </li>
          </>
        ) : (
          steps.map((step, index) => {
            const state: StepState =
              index <= doneThrough
                ? "done"
                : index === attentionIndex
                  ? "attention"
                  : index === activeIndex
                    ? "active"
                    : "upcoming";
            const isLast = index === steps.length - 1;
            const connectorTone =
              state === "done" ? "bg-success/30" : state === "attention" ? "bg-amber/30" : "bg-outline-variant";

            return (
              <li
                key={step.key}
                className={`flex items-start gap-md relative ${isLast ? "" : "pb-lg"}`}
              >
                <StepNode state={state} />
                {!isLast ? (
                  <div
                    className={`w-0.5 absolute left-3 -translate-x-1/2 top-6 bottom-0 ${connectorTone}`}
                    aria-hidden="true"
                  ></div>
                ) : null}

                <div className="flex flex-col min-w-0">
                  <span
                    className={`${stepTitleClass(state)} ${stepTextClass(state)}`}
                    data-design-text-token={state === "upcoming" ? "label-md" : "title-sm"}
                  >
                    {step.title}
                    {state === "active" ? " — in progress" : ""}
                  </span>
                  <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
                    {step.description}
                  </span>
                  {step.timestamp ? (
                    <span className="font-body text-caption-xs text-on-surface-secondary/80" data-design-text-token="caption-xs">
                      {step.timestamp}
                    </span>
                  ) : null}

                  {step.key === "shipped" && trackingCode ? (
                    <span className="mt-xs inline-flex items-center gap-sm flex-wrap">
                      <span className="font-body text-caption-xs text-on-surface-secondary tabular-nums" data-design-text-token="caption-xs">
                        Tracking {trackingCode}
                      </span>
                      <CopyButton
                        value={trackingCode}
                        label="Copy"
                        ariaLabel={`Copy tracking code ${trackingCode}`}
                        className="px-sm py-1 rounded-sm border border-outline text-navy font-label text-caption-xs flex items-center gap-xs shrink-0 bg-surface hover:bg-panel-grey transition-colors duration-state-change"
                        iconClassName="material-symbols-outlined text-[13px]"
                      />
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })
        )}
      </ol>
    </section>
  );
}
