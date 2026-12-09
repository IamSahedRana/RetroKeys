import { notFound } from "next/navigation";
import type { StoreConfig } from "@/lib/config";
import type { GetOrderResponse, OrderStatus, PaymentStatus } from "@/lib/types";
import { OrderStateView } from "@/components/order/order-state-view";

const DEV_CONFIG: StoreConfig = {
  basePrice: 699,
  compareAtPrice: 999,
  bkashNumber: "01312548959",
  deliveryWindow: "4–7 days",
  marqueeText: "",
  promoMarquee: "",
  whatsappNumber: "8801312548959",
  activeExperiment: "",
  offerDeadline: "",
  batchLabel: "",
  siteUrl: "",
  courierName: "Steadfast Express",
};

type SampleInput = {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  trxId?: string;
  verifiedAt?: string;
  received?: number;
  expected?: number;
  due?: number;
  payDeadline?: string;
  delivery?: GetOrderResponse["delivery"];
};

function makeData({
  orderStatus,
  paymentStatus,
  trxId = "",
  verifiedAt = "",
  received = 0,
  expected = 699,
  due = 0,
  payDeadline = "",
  delivery = null,
}: SampleInput): GetOrderResponse {
  return {
    order: {
      order_id: "RK-1042",
      created_at: "2026-12-01T09:15:00.000Z",
      name: "Rahim Ahmed",
      district: "Dhaka",
      area: "Dhanmondi",
      qty: 1,
      price_charged: expected,
      status: orderStatus,
    },
    payment: {
      status: paymentStatus,
      trx_id: trxId,
      amount_expected: expected,
      amount_received: received,
      amount_due: due,
      verified_at: verifiedAt,
      pay_deadline: payDeadline,
    },
    delivery,
    reviewed: false,
  };
}

const SAMPLES: Array<{ label: string; data: GetOrderResponse }> = [
  {
    label: "verifying",
    data: makeData({
      orderStatus: "payment_pending",
      paymentStatus: "pending",
      trxId: "8N7A6B5C4D",
    }),
  },
  {
    label: "confirmed (verified)",
    data: makeData({
      orderStatus: "verified",
      paymentStatus: "verified",
      trxId: "8N7A6B5C4D",
      verifiedAt: "2026-12-01T10:30:00.000Z",
      received: 699,
    }),
  },
  {
    label: "packed",
    data: makeData({
      orderStatus: "packed",
      paymentStatus: "verified",
      trxId: "8N7A6B5C4D",
      verifiedAt: "2026-12-01T10:30:00.000Z",
      received: 699,
    }),
  },
  {
    label: "shipped",
    data: makeData({
      orderStatus: "shipped",
      paymentStatus: "verified",
      trxId: "8N7A6B5C4D",
      verifiedAt: "2026-12-01T10:30:00.000Z",
      received: 699,
      delivery: {
        courier: "Steadfast Express",
        tracking_code: "SF-88421903",
        consignment_id: "CS-102938",
        pickup_date: "2026-12-03T08:00:00.000Z",
        delivered_date: "",
        status: "in_transit",
      },
    }),
  },
  {
    label: "delivered",
    data: makeData({
      orderStatus: "delivered",
      paymentStatus: "verified",
      trxId: "8N7A6B5C4D",
      verifiedAt: "2026-12-01T10:30:00.000Z",
      received: 699,
      delivery: {
        courier: "Steadfast Express",
        tracking_code: "SF-88421903",
        consignment_id: "CS-102938",
        pickup_date: "2026-12-03T08:00:00.000Z",
        delivered_date: "2026-12-06T14:20:00.000Z",
        status: "delivered",
      },
    }),
  },
  {
    label: "mismatch (amount due)",
    data: makeData({
      orderStatus: "mismatch",
      paymentStatus: "mismatch",
      trxId: "9M4K2P7R1X",
      received: 500,
      expected: 699,
      due: 199,
    }),
  },
  {
    label: "mismatch (no amount due)",
    data: makeData({
      orderStatus: "mismatch",
      paymentStatus: "mismatch",
      trxId: "9M4K2P7R1X",
      received: 699,
      expected: 699,
      due: 0,
    }),
  },
  {
    label: "not found",
    data: makeData({
      orderStatus: "not_found",
      paymentStatus: "not_found",
      trxId: "8N7A6B5C4D",
      payDeadline: "2026-12-05T12:00:00.000Z",
    }),
  },
  {
    label: "cancelled",
    data: makeData({
      orderStatus: "cancelled",
      paymentStatus: "none",
    }),
  },
  {
    label: "refunded",
    data: makeData({
      orderStatus: "refunded",
      paymentStatus: "verified",
      trxId: "8N7A6B5C4D",
      verifiedAt: "2026-12-01T10:30:00.000Z",
      received: 699,
    }),
  },
];

export default function DevOrderStatesPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="flex flex-col gap-2xl py-2xl">
      <div className="px-lg">
        <h1 className="font-headline text-headline-md text-navy">Dev fixture: order states</h1>
        <p className="font-body text-body-sm text-on-surface-secondary">
          Local development only. Each section renders a lifecycle state from sample data.
        </p>
      </div>

      {SAMPLES.map((sample) => (
        <section key={sample.label} aria-label={`Sample state: ${sample.label}`}>
          <div className="px-lg py-sm bg-panel-grey border-y border-outline-variant">
            <span className="font-label text-label-sm text-on-surface-secondary">{sample.label}</span>
          </div>
          <OrderStateView data={sample.data} config={DEV_CONFIG} phone="01712345678" />
        </section>
      ))}
    </div>
  );
}
