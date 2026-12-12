"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  BD_MOBILE_REGEX,
  normalizeBdPhone,
  normalizeTrxId,
  TRX_ID_REGEX,
} from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { track } from "@/lib/track";

const resubmitSchema = z.object({
  trx_id: z
    .string()
    .trim()
    .transform(normalizeTrxId)
    .refine((value) => TRX_ID_REGEX.test(value), {
      message: "Enter the 8–12 character TrxID from your bKash SMS",
    }),
  payer_number: z
    .string()
    .trim()
    .refine((value) => !value || BD_MOBILE_REGEX.test(normalizeBdPhone(value)), {
      message: "Enter a valid 11-digit bKash number",
    }),
});

type ResubmitValues = z.infer<typeof resubmitSchema>;

type Props = {
  orderId: string;
  defaultPayerNumber?: string;
  trxHelper?: string;
  supportHref?: string | null;
};

export function ResubmitTrxForm({
  orderId,
  defaultPayerNumber = "",
  trxHelper = "8–12 characters, found in your bKash SMS",
  supportHref = null,
}: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ResubmitValues>({
    resolver: zodResolver(resubmitSchema),
    defaultValues: {
      trx_id: "",
      payer_number: normalizeBdPhone(defaultPayerNumber),
    },
    mode: "onSubmit",
  });

  const trxRegistration = register("trx_id");

  const onSubmit = async (values: ResubmitValues) => {
    setFormError(null);
    track("trx_resubmit", { order_id_present: true });
    const payerNumber = normalizeBdPhone(values.payer_number);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res: Response;
      try {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intent: "resubmit_trx",
            order_id: orderId,
            trx_id: normalizeTrxId(values.trx_id),
            ...(payerNumber ? { payer_number: payerNumber } : {}),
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
            : "Could not resubmit your TrxID. Please try again.";
        const code = json && "code" in json ? json.code : undefined;

        if (code === "UNAUTHORIZED" || res.status === 401 || res.status === 403) {
          toast.error(message);
          router.push(ROUTES.order(orderId));
          router.refresh();
          return;
        }
        if (code === "ALREADY_SUBMITTED" || code === "BAD_STATE" || res.status === 409) {
          toast.success(message);
          router.push(ROUTES.order(orderId));
          router.refresh();
          return;
        }

        setFormError(message);
        toast.error(message);
        return;
      }

      toast.success("New TrxID submitted. We are verifying it now.");
      router.push(ROUTES.order(orderId));
      router.refresh();
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setFormError(message);
      toast.error(message);
    }
  };

  const onInvalid = () => {
    if (errors.trx_id) {
      setFocus("trx_id");
    } else if (errors.payer_number) {
      setFocus("payer_number");
    }
    toast.error("Please check the highlighted fields.");
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="bg-panel-grey border border-outline-variant rounded-md p-lg flex flex-col gap-lg"
    >
      <div className="flex flex-col gap-xs">
        <label htmlFor="resubmit-trx" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
          New Transaction ID (TrxID)
        </label>
        <input
          id="resubmit-trx"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          placeholder="e.g. 9M4K2P7R1X"
          aria-invalid={!!errors.trx_id}
          aria-describedby={errors.trx_id ? "resubmit-trx-error resubmit-trx-helper" : "resubmit-trx-helper"}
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
              .slice(0, 12);
            void trxRegistration.onChange(event);
          }}
        />
        {errors.trx_id ? (
          <p id="resubmit-trx-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
            {errors.trx_id.message}
          </p>
        ) : null}
        <p id="resubmit-trx-helper" className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
          {trxHelper}
        </p>
      </div>

      <div className="flex flex-col gap-xs">
        <label htmlFor="resubmit-payer" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
          bKash number you paid from <span className="font-normal text-on-surface-secondary">(optional)</span>
        </label>
        <input
          id="resubmit-payer"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={11}
          placeholder="e.g. 01712345678"
          aria-invalid={!!errors.payer_number}
          aria-describedby={errors.payer_number ? "resubmit-payer-error" : undefined}
          className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 tabular-nums ${
            errors.payer_number
              ? "border-red-600 focus:border-red-600 focus:ring-red-600"
              : "border-outline focus:border-navy focus:ring-navy"
          }`}
          {...register("payer_number")}
        />
        {errors.payer_number ? (
          <p id="resubmit-payer-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
            {errors.payer_number.message}
          </p>
        ) : null}
      </div>

      {formError ? (
        <p className="font-body text-body-sm text-error" role="alert" data-design-text-token="body-sm">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-col gap-md">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-[48px] bg-navy hover:bg-navy-hover disabled:opacity-60 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
        >
          <span data-design-text-token="label-md">
            {isSubmitting ? "Submitting..." : "Resubmit TrxID"}
          </span>
        </button>

        {supportHref ? (
          <a
            href={supportHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp_click", { position: "resubmit_support" })}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
              chat
            </span>
            <span data-design-text-token="label-md">WhatsApp support</span>
          </a>
        ) : null}
      </div>

      <Link
        href={ROUTES.home}
        className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        <span data-design-text-token="label-md">Continue shopping</span>
      </Link>
    </form>
  );
}

