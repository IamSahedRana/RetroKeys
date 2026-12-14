"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  BD_MOBILE_REGEX,
  isValidOrderId,
  normalizeBdPhone,
  normalizeOrderId,
} from "@/lib/validators";
import { ROUTES } from "@/lib/routes";

const LOOKUP_ERROR =
  "We couldn't find an order with those details. Please check your Order ID and phone number.";
const NETWORK_ERROR = "We couldn't check tracking right now. Please try again.";

const lookupSchema = z.object({
  order_id: z
    .string()
    .trim()
    .transform(normalizeOrderId)
    .refine(isValidOrderId, {
      message: "Enter a valid Order ID (for example: RK-1042).",
    }),
  phone: z
    .string()
    .trim()
    .transform(normalizeBdPhone)
    .refine((value) => BD_MOBILE_REGEX.test(value), {
      message: "Enter a valid 11-digit phone number.",
    }),
  website: z.string().optional(),
});

type LookupValues = z.infer<typeof lookupSchema>;

type Props = {
  prefilledOrderId?: string;
  initialMessage?: string;
};

export function TrackLookupForm({ prefilledOrderId = "", initialMessage }: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      order_id: prefilledOrderId,
      phone: "",
      website: "",
    },
    mode: "onSubmit",
  });

  const orderIdRegistration = register("order_id");

  const onSubmit = async (values: LookupValues) => {
    // Honeypot: silently stop automated submissions.
    if (values.website && values.website.trim().length > 0) {
      return;
    }

    setFormError(null);
    const orderId = normalizeOrderId(values.order_id);
    const phone = normalizeBdPhone(values.phone);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res: Response;
      try {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intent: "lookup",
            order_id: orderId,
            phone,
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
        const code = json && "code" in json ? json.code : undefined;
        const message =
          res.status === 400 || res.status === 404 || code === "NOT_FOUND" || code === "BAD_REQUEST"
            ? LOOKUP_ERROR
            : NETWORK_ERROR;
        setFormError(message);
        toast.error(message);
        return;
      }

      toast.success("Order found. Loading tracking...");
      router.replace(ROUTES.trackWithId(orderId));
      router.refresh();
    } catch {
      setFormError(NETWORK_ERROR);
      toast.error(NETWORK_ERROR);
    }
  };

  const onInvalid = (formErrors: typeof errors) => {
    if (formErrors.order_id) {
      setFocus("order_id");
    } else if (formErrors.phone) {
      setFocus("phone");
    }
    toast.error("Please check the highlighted fields.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <label
          htmlFor="track-order-id"
          className="font-label text-label-md text-on-navy"
          data-design-text-token="label-md"
        >
          Order ID (e.g. RK-1042)
        </label>
        <input
          id="track-order-id"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="Order ID (e.g. RK-1042)"
          aria-invalid={!!errors.order_id}
          aria-describedby={errors.order_id ? "track-order-id-error" : undefined}
          className={`w-full h-[48px] px-lg bg-surface text-on-surface border rounded-DEFAULT font-body text-body-md uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-2 tabular-nums ${
            errors.order_id
              ? "border-red-300 text-red-700 focus:border-red-500 focus:ring-red-300"
              : "border-outline focus:border-sky-blue focus:ring-sky-blue"
          }`}
          {...orderIdRegistration}
          onChange={(event) => {
            event.target.value = event.target.value.toUpperCase().slice(0, 24);
            void orderIdRegistration.onChange(event);
          }}
        />
        {errors.order_id ? (
          <p
            id="track-order-id-error"
            className="font-body text-caption-xs text-red-200"
            data-design-text-token="caption-xs"
          >
            {errors.order_id.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-xs">
        <label
          htmlFor="track-phone"
          className="font-label text-label-md text-on-navy"
          data-design-text-token="label-md"
        >
          Phone number
        </label>
        <input
          id="track-phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={11}
          placeholder="e.g. 01712345678"
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? "track-phone-error" : undefined}
          className={`w-full h-[48px] px-lg bg-surface text-on-surface border rounded-DEFAULT font-body text-body-md placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-2 tabular-nums ${
            errors.phone
              ? "border-red-300 text-red-700 focus:border-red-500 focus:ring-red-300"
              : "border-outline focus:border-sky-blue focus:ring-sky-blue"
          }`}
          {...register("phone")}
        />
        {errors.phone ? (
          <p
            id="track-phone-error"
            className="font-body text-caption-xs text-red-200"
            data-design-text-token="caption-xs"
          >
            {errors.phone.message}
          </p>
        ) : null}
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="track-website">Website</label>
        <input
          id="track-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      {formError || initialMessage ? (
        <p className="font-body text-body-sm text-red-200" role="alert" data-design-text-token="body-sm">
          {formError ?? initialMessage}
        </p>
      ) : null}

      <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="h-12 bg-navy hover:bg-navy-hover disabled:opacity-70 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-sm transition-all duration-state-change ease-state-change"
            >
              {isSubmitting ? (
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-on-navy/40 border-t-on-navy" aria-hidden="true" />
              ) : (
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
              )}
              <span data-design-text-token="label-md">{isSubmitting ? "Checking..." : "Track"}</span>
            </button>
    </form>
  );
}

