import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrderAccess } from "@/lib/auth";
import { getStoreConfig } from "@/lib/config";
import { SheetsError } from "@/lib/errors";
import { getOrder } from "@/lib/sheets";
import { isValidOrderId, normalizeOrderId } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { PhoneVerificationForm } from "@/components/order/phone-verification-form";
import { OrderStateView } from "@/components/order/order-state-view";
import { resolveOrderView } from "@/lib/order-utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Your order - RetroKeys",
  description: "Track the status of your RetroKeys order.",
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
              href={ROUTES.order(orderId)}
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

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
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

  if (resolveOrderView(data.order.status, data.payment.status) === "pay") {
    redirect(ROUTES.orderPay(orderId));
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

  return <OrderStateView data={data} config={config} phone={access.phone} />;
}
