"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BD_MOBILE_REGEX } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";

const schema = z.object({
  phone: z
    .string()
    .trim()
    .regex(BD_MOBILE_REGEX, "Enter a valid 11-digit Bangladeshi number"),
});

type Values = z.infer<typeof schema>;

type Props = {
  orderId: string;
  message?: string;
  title?: string;
  submitLabel?: string;
};

export function PhoneVerificationForm({
  orderId,
  message,
  title = "Verify it's you",
  submitLabel = "Open my order",
}: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { phone: "" },
    mode: "onSubmit",
  });

  const onSubmit = async (values: Values) => {
    setFormError(null);
    const friendly = "We couldn't find an order with those details.";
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
            phone: values.phone.trim(),
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
      const json = (await res.json().catch(() => null)) as
        | { ok: true }
        | { ok: false; message?: string }
        | null;

      if (!res.ok || !json || !("ok" in json) || json.ok !== true) {
        setFormError(friendly);
        toast.error(friendly);
        return;
      }

      toast.success("Order verified. Loading your order...");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection and try again.");
      toast.error("Network error. Please try again.");
    }
  };

  return (
    <main className="mx-auto w-full max-w-[430px] bg-surface md:max-w-3xl lg:max-w-5xl min-h-[884px] flex flex-col">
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

      <div className="px-lg py-2xl flex flex-col gap-xl flex-1">
        <section aria-label="Verify your order" className="flex flex-col items-center text-center gap-md pt-sm">
          <div className="w-20 h-20 rounded-full bg-light-blue border border-sky-blue/40 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-[38px] text-navy"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              lock
            </span>
          </div>
          <div className="flex flex-col gap-sm">
            <h1 className="font-headline text-headline-md text-navy text-balance" data-design-text-token="headline-md">
              {title}
            </h1>
            <p className="font-body text-body-sm text-on-surface-secondary text-pretty" data-design-text-token="body-sm">
              Enter the mobile number you used at checkout to open this order.
            </p>
          </div>
        </section>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="bg-panel-grey border border-outline-variant rounded-md p-lg flex flex-col gap-lg"
        >
          <div className="flex flex-col gap-xs">
            <label htmlFor="verify-phone" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Mobile number
            </label>
            <div
              className={`flex items-center h-[48px] bg-surface rounded-DEFAULT overflow-hidden focus-within:ring-1 ${
                errors.phone
                  ? "border-2 border-red-600 focus-within:ring-red-600"
                  : "border border-outline focus-within:border-navy focus-within:ring-navy"
              }`}
            >
              <span className="h-full px-md bg-panel-grey border-r border-outline-variant font-label text-label-md text-on-surface flex items-center shrink-0">
                +88
              </span>
              <input
                id="verify-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                placeholder="e.g. 01712345678"
                aria-invalid={!!errors.phone}
                className="flex-1 h-full px-md bg-transparent border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-0 tabular-nums"
                {...register("phone")}
              />
            </div>
            {errors.phone ? (
              <p className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.phone.message}
              </p>
            ) : null}
          </div>

          {formError || message ? (
            <p className="font-body text-body-sm text-error" role="alert" data-design-text-token="body-sm">
              {formError ?? message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover disabled:opacity-60 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">
              {isSubmitting ? "Checking..." : submitLabel}
            </span>
          </button>
        </form>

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
    </main>
  );
}


