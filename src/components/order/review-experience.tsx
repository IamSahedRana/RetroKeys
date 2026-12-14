"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ROUTES } from "@/lib/routes";

const reviewSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, "Choose a star rating.")
    .max(5, "Choose a star rating."),
  text: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(600, "Please keep your review under 600 characters."),
  photo_url: z
    .string()
    .trim()
    .max(500, "Image link is too long.")
    .refine((value) => value === "" || /^https:\/\/[^\s]+$/i.test(value), {
      message: "Enter a valid https image link.",
    }),
  website: z.string().optional(),
});

type ReviewValues = z.infer<typeof reviewSchema>;

type Props = {
  orderId: string;
  productName: string;
  qty: number;
};

type ReviewState = "form" | "success" | "already" | "not-delivered";

export function ReviewExperience({ orderId, productName, qty }: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [state, setState] = useState<ReviewState>("form");
  const [isLocked, setIsLocked] = useState(false);

  const {
    register,
    handleSubmit,
    setFocus,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 0,
      text: "",
      photo_url: "",
      website: "",
    },
    mode: "onSubmit",
  });

  const selectedRating = useWatch({ control, name: "rating" }) ?? 0;
  const text = useWatch({ control, name: "text" }) ?? "";

  const onSubmit = async (values: ReviewValues) => {
    if (isLocked || isSubmitting) return;
    if (values.website && values.website.trim().length > 0) return;

    setIsLocked(true);
    setFormError(null);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res: Response;
      try {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intent: "review",
            order_id: orderId,
            rating: values.rating,
            text: values.text.trim(),
            ...(values.photo_url.trim() ? { photo_url: values.photo_url.trim() } : {}),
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

        if (code === "ALREADY_REVIEWED") {
          setState("already");
          toast.success("You already reviewed this order. Thank you!");
          return;
        }

        if (code === "BAD_STATE") {
          setState("not-delivered");
          return;
        }

        if (code === "UNAUTHORIZED" || res.status === 401 || res.status === 403) {
          toast.error("Please verify your phone number again.");
          router.refresh();
          return;
        }

        const message =
          res.status === 503 || code === "BUSY" || code === "INTERNAL"
            ? "We couldn't submit your review right now. Please try again."
            : json && "message" in json && typeof json.message === "string"
              ? json.message
              : "We couldn't submit your review. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      setState("success");
      toast.success("Review received. Thank you!");
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsLocked(false);
    }
  };

  const onInvalid = (formErrors: typeof errors) => {
    if (formErrors.rating) {
      setFocus("rating");
    } else if (formErrors.text) {
      setFocus("text");
    } else if (formErrors.photo_url) {
      setFocus("photo_url");
    }
    toast.error("Please check the highlighted fields.");
  };

  if (state === "success") {
    return (
      <section
        aria-label="Review received"
        className="flex flex-col items-center text-center gap-md pt-sm"
      >
        <div className="w-20 h-20 rounded-full bg-success-tint border border-success/20 flex items-center justify-center">
          <span
            className="material-symbols-outlined text-[38px] text-success"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            favorite
          </span>
        </div>
        <div className="flex flex-col gap-sm">
          <h1
            className="font-headline text-headline-md text-navy text-balance"
            data-design-text-token="headline-md"
          >
            Thank you for your review!
          </h1>
          <p
            className="font-body text-body-sm text-on-surface-secondary text-pretty"
            data-design-text-token="body-sm"
          >
            Your review was received. It will appear on the product page after a quick check.
          </p>
        </div>
        <div className="w-full flex flex-col gap-md pt-sm">
          <Link
            href={ROUTES.order(orderId)}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Back to my order</span>
          </Link>
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
        </div>
      </section>
    );
  }

  if (state === "already") {
    return (
      <section
        aria-label="Already reviewed"
        className="flex flex-col items-center text-center gap-md pt-sm"
      >
        <div className="w-20 h-20 rounded-full bg-light-blue border border-sky-blue/40 flex items-center justify-center">
          <span
            className="material-symbols-outlined text-[38px] text-navy"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            reviews
          </span>
        </div>
        <div className="flex flex-col gap-sm">
          <h1
            className="font-headline text-headline-md text-navy text-balance"
            data-design-text-token="headline-md"
          >
            You already reviewed this order
          </h1>
          <p
            className="font-body text-body-sm text-on-surface-secondary text-pretty"
            data-design-text-token="body-sm"
          >
            Thank you for sharing your experience with other buyers.
          </p>
        </div>
        <div className="w-full flex flex-col gap-md pt-sm">
          <Link
            href={ROUTES.order(orderId)}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Back to my order</span>
          </Link>
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
        </div>
      </section>
    );
  }

  if (state === "not-delivered") {
    return (
      <section
        aria-label="Review not available yet"
        className="flex flex-col items-center text-center gap-md pt-sm"
      >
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
          <h1
            className="font-headline text-headline-md text-navy text-balance"
            data-design-text-token="headline-md"
          >
            Your review opens after delivery
          </h1>
          <p
            className="font-body text-body-sm text-on-surface-secondary text-pretty"
            data-design-text-token="body-sm"
          >
            You can share your experience once your order is marked delivered.
          </p>
        </div>
        <div className="w-full flex flex-col gap-md pt-sm">
          <Link
            href={ROUTES.order(orderId)}
            className="w-full h-[48px] bg-navy hover:bg-navy-hover text-on-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">View order status</span>
          </Link>
          <Link
            href={ROUTES.home}
            className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center transition-colors duration-state-change"
          >
            <span data-design-text-token="label-md">Continue shopping</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-xl">
      <section aria-label="Review introduction" className="flex flex-col items-center text-center gap-md pt-sm">
        <div className="w-20 h-20 rounded-full bg-light-blue border border-sky-blue/40 flex items-center justify-center">
          <span
            className="material-symbols-outlined text-[38px] text-navy"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            star
          </span>
        </div>
        <div className="flex flex-col gap-sm">
          <h1
            className="font-headline text-headline-md text-navy text-balance"
            data-design-text-token="headline-md"
          >
            How was your order?
          </h1>
          <p
            className="font-body text-body-sm text-on-surface-secondary text-pretty"
            data-design-text-token="body-sm"
          >
            Your honest feedback helps other buyers and helps us improve.
          </p>
        </div>
      </section>

      <section
        aria-label="Order summary"
        className="bg-panel-grey border border-outline-variant rounded-md p-md flex items-center justify-between gap-sm"
      >
        <span className="font-title text-title-sm text-navy tabular-nums" data-design-text-token="title-sm">
          {orderId}
        </span>
        <span
          className="font-body text-caption-xs text-on-surface-secondary text-right"
          data-design-text-token="caption-xs"
        >
          {productName} × {qty}
        </span>
      </section>

      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="bg-surface border border-outline-variant rounded-md p-lg flex flex-col gap-lg shadow-soft"
      >
        <fieldset className="flex flex-col gap-sm">
          <legend
            className="font-label text-label-md text-on-surface"
            data-design-text-token="label-md"
          >
            Your rating
          </legend>
          <div className="flex items-center justify-center gap-sm py-xs">
            {[1, 2, 3, 4, 5].map((star) => (
              <label
                key={star}
                className="rounded-sm p-1 cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy has-[:focus-visible]:ring-offset-2"
              >
                <input
                  type="radio"
                  value={star}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                  className="sr-only"
                  {...register("rating", { valueAsNumber: true })}
                />
                <span
                  className={`material-symbols-outlined text-[38px] transition-colors duration-state-change ${
                    star <= selectedRating ? "text-star-gold" : "text-outline"
                  }`}
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  star
                </span>
              </label>
            ))}
          </div>
          {errors.rating ? (
            <p className="font-body text-caption-xs text-error text-center" role="alert" data-design-text-token="caption-xs">
              {errors.rating.message}
            </p>
          ) : null}
        </fieldset>

        <div className="flex flex-col gap-xs">
          <label
            htmlFor="review-text"
            className="font-label text-label-md text-on-surface"
            data-design-text-token="label-md"
          >
            Your review
          </label>
          <textarea
            id="review-text"
            rows={5}
            maxLength={600}
            placeholder="Tell us what you liked, how it feels, or how you use it."
            aria-invalid={!!errors.text}
            aria-describedby={errors.text ? "review-text-error review-text-helper" : "review-text-helper"}
            className={`w-full px-md py-md bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${
              errors.text
                ? "border-red-600 focus:border-red-600 focus:ring-red-600"
                : "border-outline focus:border-navy focus:ring-navy"
            }`}
            {...register("text")}
          />
          {errors.text ? (
            <p id="review-text-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
              {errors.text.message}
            </p>
          ) : null}
          <div
            id="review-text-helper"
            className="flex items-center justify-between gap-sm font-body text-caption-xs text-on-surface-secondary"
            data-design-text-token="caption-xs"
          >
            <span>10–600 characters. Bangla is welcome.</span>
            <span className="tabular-nums">{text.length}/600</span>
          </div>
        </div>

        <div className="flex flex-col gap-xs">
          <label
            htmlFor="review-photo"
            className="font-label text-label-md text-on-surface"
            data-design-text-token="label-md"
          >
            Image link <span className="font-normal text-on-surface-secondary">(optional)</span>
          </label>
          <input
            id="review-photo"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://..."
            aria-invalid={!!errors.photo_url}
            aria-describedby={errors.photo_url ? "review-photo-error review-photo-helper" : "review-photo-helper"}
            className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${
              errors.photo_url
                ? "border-red-600 focus:border-red-600 focus:ring-red-600"
                : "border-outline focus:border-navy focus:ring-navy"
            }`}
            {...register("photo_url")}
          />
          {errors.photo_url ? (
            <p id="review-photo-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
              {errors.photo_url.message}
            </p>
          ) : null}
          <p id="review-photo-helper" className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
            Paste a public https image link. File uploads are not accepted.
          </p>
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="review-website">Website</label>
          <input
            id="review-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("website")}
          />
        </div>

        {formError ? (
          <p className="font-body text-body-sm text-error" role="alert" data-design-text-token="body-sm">
            {formError}
          </p>
        ) : null}

        <button
            type="submit"
            disabled={isSubmitting || isLocked}
            aria-busy={isSubmitting || isLocked}
            className="w-full h-[52px] bg-navy hover:bg-navy-hover disabled:opacity-70 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-lg flex items-center justify-center gap-sm transition-all"
          >
            {isSubmitting || isLocked ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-on-navy/40 border-t-on-navy" aria-hidden="true" />
            ) : (
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">send</span>
            )}
            <span data-design-text-token="label-lg">
              {isSubmitting || isLocked ? "Sending..." : "Submit review"}
            </span>
          </button>
      </form>

      <Link
        href={ROUTES.order(orderId)}
        className="w-full h-[48px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        <span data-design-text-token="label-md">Back to my order</span>
      </Link>
    </div>
  );
}
