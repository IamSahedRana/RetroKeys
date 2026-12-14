"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { normalizeBdPhone, normalizeTrxId } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { track } from "@/lib/track";
import { markPaymentSubmitted } from "@/components/track/payment-page-tracker";

const paymentSchema = z.object({
  payer_number: z
    .string()
    .trim()
    .regex(/^01[3-9]\d{8}$/, "Enter the 11-digit bKash number you paid from"),
  trx_id: z
    .string()
    .trim()
    .transform(normalizeTrxId)
    .refine((value) => /^[A-Z0-9]{10}$/.test(value), {
      message: "Enter the 10-character TrxID (A-Z, 0-9) from your bKash SMS",
    }),
  preorder: z.boolean().refine((value) => value, {
    message: "Please confirm the preorder terms to continue",
  }),
});

type PaymentValues = z.infer<typeof paymentSchema>;

type Props = {
  orderId: string;
  defaultPayerNumber?: string;
  deliveryWindow: string;
};

export function PaymentForm({ orderId, defaultPayerNumber = "", deliveryWindow }: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PaymentValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      payer_number: normalizeBdPhone(defaultPayerNumber),
      trx_id: "",
      preorder: true,
    },
    mode: "onSubmit",
  });

  const trxRegistration = register("trx_id");

  const onSubmit = async (values: PaymentValues) => {
    setFormError(null);
    track("trx_submit", { order_id_present: true });
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res: Response;
      try {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intent: "submit_trx",
            order_id: orderId,
            payer_number: normalizeBdPhone(values.payer_number),
            trx_id: normalizeTrxId(values.trx_id),
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      const json = (await res.json().catch(() => null)) as
        | { ok: true }
        | { ok: false; code?: string; message?: string }
        | null;

      if (!res.ok || !json || !("ok" in json) || json.ok !== true) {
        const message =
          json && "message" in json && typeof json.message === "string"
            ? json.message
            : "Could not submit your payment. Please try again.";
        const code = json && "code" in json ? json.code : undefined;

        if (code === "ALREADY_SUBMITTED" || code === "BAD_STATE" || res.status === 409) {
          markPaymentSubmitted(orderId);
          toast.success(message);
          router.push(ROUTES.order(orderId));
          router.refresh();
          return;
        }
        if (code === "UNAUTHORIZED" || res.status === 401 || res.status === 403) {
          toast.error(message);
          router.push(ROUTES.order(orderId));
          router.refresh();
          return;
        }

        setFormError(message);
        toast.error(message);
        return;
      }

      markPaymentSubmitted(orderId);
      toast.success("TrxID received. We are verifying your payment.");
      router.push(ROUTES.order(orderId));
      router.refresh();
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setFormError(message);
      toast.error(message);
    }
  };

  const onInvalid = () => {
    const firstInvalid = (["payer_number", "trx_id", "preorder"] as const).find(
      (field) => errors[field],
    );
    if (firstInvalid) {
      setFocus(firstInvalid);
    }
    toast.error("Please check the highlighted fields.");
  };

  return (
    <>
      <form
        id="payment-form"
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="flex flex-col gap-lg"
      >
        <div className="flex flex-col gap-xs">
          <label htmlFor="payer-bkash" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
            bKash number you paid from
          </label>
          <input
            id="payer-bkash"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={11}
            placeholder="e.g. 01712345678"
            aria-invalid={!!errors.payer_number}
            aria-describedby={errors.payer_number ? "payer-error" : undefined}
            className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 tabular-nums ${
              errors.payer_number
                ? "border-red-600 focus:border-red-600 focus:ring-red-600"
                : "border-outline focus:border-navy focus:ring-navy"
            }`}
            {...register("payer_number")}
          />
          {errors.payer_number ? (
            <p id="payer-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
              {errors.payer_number.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="trx-id" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
            Transaction ID (TrxID)
          </label>
          <input
            id="trx-id"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={10}
            placeholder="e.g. 9N7A6B5C4D"
            aria-invalid={!!errors.trx_id}
            aria-describedby={errors.trx_id ? "trx-error trx-helper" : "trx-helper"}
            className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md uppercase tracking-wider text-on-surface placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${
              errors.trx_id
                ? "border-red-600 focus:border-red-600 focus:ring-red-600"
                : "border-outline focus:border-navy focus:ring-navy"
            }`}
            {...trxRegistration}
            onChange={(event) => {
              event.target.value = event.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 10);
              void trxRegistration.onChange(event);
            }}
          />
          {errors.trx_id ? (
            <p id="trx-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
              {errors.trx_id.message}
            </p>
          ) : null}
          <p id="trx-helper" className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
            10 characters (A-Z, 0-9), found in your bKash SMS
          </p>
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="preorder-confirm" className="flex items-start gap-sm cursor-pointer">
            <input
              id="preorder-confirm"
              type="checkbox"
              aria-invalid={!!errors.preorder}
              aria-describedby={errors.preorder ? "preorder-error" : undefined}
              className="mt-0.5 w-5 h-5 rounded-sm border-navy text-navy focus:ring-navy shrink-0"
              {...register("preorder")}
            />
            <span className="font-body text-body-sm text-on-surface leading-snug" data-design-text-token="body-sm">
              I understand this is a preorder. Delivery in {deliveryWindow} after payment verification.
            </span>
          </label>
          {errors.preorder ? (
            <p id="preorder-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
              {errors.preorder.message}
            </p>
          ) : null}
        </div>

        {formError ? (
          <p className="font-body text-body-sm text-error" role="alert" data-design-text-token="body-sm">
            {formError}
          </p>
        ) : null}
      </form>

      <div className="fixed bottom-0 left-0 right-0 z-30 w-full border-t border-outline-variant bg-surface/95 shadow-sticky backdrop-blur">
        <div className="mx-auto w-full max-w-[430px] px-lg py-md md:max-w-3xl lg:max-w-5xl">
          <button
            type="submit"
            form="payment-form"
            disabled={isSubmitting}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover disabled:opacity-70 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-sm transition-all duration-state-change"
          >
            {isSubmitting ? (
              <>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-on-navy/40 border-t-on-navy" aria-hidden="true" />
                <span data-design-text-token="label-md">Confirming...</span>
              </>
            ) : (
              <span data-design-text-token="label-md">Submit payment &amp; place order</span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}

