"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { DISTRICTS, getAreaSuggestions } from "@/lib/bd-locations";
import { BD_MOBILE_REGEX } from "@/lib/validators";
import { ROUTES } from "@/lib/routes";
import { ASSETS } from "@/lib/assets";
import { track } from "@/lib/track";
import { MAX_QTY, getPriceForQty } from "@/lib/pricing";

const DRAFT_KEY = "rk_checkout_draft_v1";

const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(BD_MOBILE_REGEX, "Enter a valid 11-digit Bangladeshi number"),
  district: z.string().trim().min(2, "Please select a district"),
  area: z.string().trim().min(2, "Please enter your area / thana").max(80, "Area is too long"),
  address: z.string().trim().min(8, "Please enter your full address").max(300, "Address is too long"),
  note: z.string().trim().max(300, "Note is too long").optional().or(z.literal("")),
  website: z.string().optional(), // honeypot
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

type Props = {
  productName: string;
  deliveryWindow: string;
  whatsappHref: string;
  initialQty?: 1 | 2 | 3;
};

function makeClientToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rk_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function formatMoney(amount: number): string {
  return `${amount} Tk`;
}

const QTY_OPTIONS = [
  { qty: 1 as const, label: "1 piece", price: 375, note: "Free delivery" },
  { qty: 2 as const, label: "2 pieces", price: 649, note: "Free delivery" },
  { qty: 3 as const, label: "3 pieces", price: 899, note: "Free delivery" },
];

export function CheckoutForm({ productName, deliveryWindow, whatsappHref, initialQty }: Props) {
  const router = useRouter();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [apiDown, setApiDown] = useState(false);
  const [qty, setQty] = useState<1 | 2 | 3>(initialQty ?? 1);
  const restoredRef = useRef(false);

  const price = getPriceForQty(qty);

  const {
    register,
    handleSubmit,
    control,
    getValues,
    reset,
    setValue,
    formState: { errors, isSubmitting, touchedFields, submitCount },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      phone: "",
      district: "Dhaka",
      area: "",
      address: "",
      note: "",
      website: "",
    },
    mode: "onSubmit",
  });

  const selectedDistrict = useWatch({ control, name: "district" }) || "Dhaka";
  const phoneValue = useWatch({ control, name: "phone" }) || "";
  const areaValue = useWatch({ control, name: "area" }) || "";
  const areaSuggestions = useMemo(() => getAreaSuggestions(selectedDistrict), [selectedDistrict]);
  const [areaOpen, setAreaOpen] = useState(false);
  const areaBoxRef = useRef<HTMLDivElement>(null);
  const prevDistrictRef = useRef<string>("");
  const areaReg = register("area");

  const filteredAreas = useMemo(() => {
    const q = areaValue.trim().toLowerCase();
    if (!q) return areaSuggestions;
    return areaSuggestions.filter((a) => a.toLowerCase().includes(q));
  }, [areaSuggestions, areaValue]);

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (!areaBoxRef.current) return;
      if (!areaBoxRef.current.contains(e.target as Node)) {
        setAreaOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  useEffect(() => {
    if (!prevDistrictRef.current) {
      prevDistrictRef.current = selectedDistrict;
      return;
    }
    if (prevDistrictRef.current === selectedDistrict) return;
    prevDistrictRef.current = selectedDistrict;
    const nextAreas = getAreaSuggestions(selectedDistrict);
    const currentArea = getValues("area").trim().toLowerCase();
    const exists = nextAreas.some((a) => a.toLowerCase() === currentArea);
    if (currentArea && !exists) {
      setValue("area", "", { shouldDirty: true, shouldValidate: false });
    }
    setAreaOpen(false);
  }, [selectedDistrict, getValues, setValue]);

  // Restore draft / URL qty
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    // URL qty takes priority (user selected from homepage)
    const urlQty = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("qty") : null;
    const hasUrlQty = urlQty === "1" || urlQty === "2" || urlQty === "3";
    if (hasUrlQty) {
      setQty(urlQty === "1" ? 1 : urlQty === "2" ? 2 : 3);
    } else if (initialQty === 1 || initialQty === 2 || initialQty === 3) {
      setQty(initialQty);
    }

    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<CheckoutFormValues> & { qty?: number };
      const current = getValues();
      reset({
        ...current,
        name: typeof draft.name === "string" ? draft.name : current.name,
        phone: typeof draft.phone === "string" ? draft.phone : current.phone,
        district: typeof draft.district === "string" && draft.district ? draft.district : current.district,
        area: typeof draft.area === "string" ? draft.area : current.area,
        address: typeof draft.address === "string" ? draft.address : current.address,
        note: typeof draft.note === "string" ? draft.note : current.note,
        website: "",
      });
      if (!hasUrlQty && !(initialQty === 1 || initialQty === 2 || initialQty === 3) && (draft.qty === 1 || draft.qty === 2 || draft.qty === 3)) {
        setQty(draft.qty);
      }
    } catch {
      // ignore draft restore errors
    }
  }, [getValues, reset, initialQty]);

  // Save draft
  const watchedValues = useWatch({ control });
  useEffect(() => {
    try {
      const draft = { ...(watchedValues as CheckoutFormValues), qty };
      delete (draft as { website?: string }).website;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [watchedValues, qty]);

  const phoneTouched = !!touchedFields.phone || submitCount > 0 || phoneValue.trim().length > 0;
  const phoneValid = BD_MOBILE_REGEX.test(phoneValue.trim());
  const showPhoneError = phoneTouched && !phoneValid;

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitError(null);
    setApiDown(false);
    track("checkout_submit", { qty });

    const clientToken = makeClientToken();
    const payload = {
      intent: "create" as const,
      name: values.name.trim(),
      phone: values.phone.trim(),
      district: values.district.trim(),
      area: values.area.trim(),
      address: values.address.trim(),
      note: values.note?.trim() || "",
      qty,
      client_token: clientToken,
      website: values.website || "",
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res: Response;
      try {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      const json = (await res.json().catch(() => null)) as
        | { ok: true; data: { order_id: string } }
        | { ok: false; code?: string; message?: string }
        | null;

      if (!res.ok || !json || !("ok" in json) || json.ok !== true) {
        const message =
          json && "message" in json && typeof json.message === "string"
            ? json.message
            : "Could not place your order. Please try again.";
        const code = json && "code" in json ? json.code : undefined;
        if (code === "NETWORK_ERROR" || code === "BUSY" || code === "INTERNAL" || res.status >= 503) {
          setApiDown(true);
        }
        setSubmitError(message);
        toast.error(message);
        return;
      }

      const orderId = json.data.order_id;
      if (!orderId) {
        const message = "Could not place your order. Please try again.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }

      track("order_created", { order_id_present: true, qty });
      toast.success("Order details saved. Continue to payment.");
      router.push(ROUTES.orderPay(orderId));
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setApiDown(true);
      setSubmitError(message);
      toast.error(message);
    }
  };

  const onInvalid = () => {
    const firstKey = ["name", "phone", "district", "area", "address", "note"] as const;
    let first: string | null = null;
    for (const key of firstKey) {
      if (errors[key]) {
        if (!first) first = key;
        track("field_error", { field: key });
      }
    }
    if (first) {
      const el = document.querySelector<HTMLElement>(`[name="${first}"]`);
      el?.focus();
    }
    toast.error("Please fix the highlighted fields.");
  };

  return (
    <>
      <div className="px-lg pt-lg flex flex-col gap-lg flex-1">
        <section aria-label="Order summary" className="bg-panel-grey border border-outline-variant rounded-DEFAULT overflow-hidden">
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            className="w-full p-md flex items-center justify-between gap-md text-left"
          >
            <div className="flex items-center gap-md min-w-0">
              <div className="w-12 h-12 rounded-sm bg-surface border border-outline-variant overflow-hidden shrink-0 relative">
                <Image
                  src={ASSETS.productThumb.src}
                  alt={ASSETS.productThumb.alt}
                  fill
                  sizes="48px"
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-sm text-on-surface truncate" data-design-text-token="title-sm">
                  {productName} - {qty}
                </span>
                <span className="inline-flex items-center gap-0.5 font-label text-label-sm text-navy" data-design-text-token="label-sm">
                  <span>{summaryOpen ? "Hide details" : "Show details"}</span>
                  <span
                    className={`material-symbols-outlined text-[16px] transition-transform duration-accordion-expand ${summaryOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </span>
              </div>
            </div>
            <span className="font-title text-title-md text-navy tabular-nums shrink-0" data-design-text-token="title-md">
              {formatMoney(price)}
            </span>
          </button>

          {summaryOpen && (
            <div className="px-md pb-md pt-sm border-t border-outline-variant flex flex-col gap-xs">
              <div className="flex items-center justify-between font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
                <span>Quantity</span>
                <span className="text-navy font-medium">{qty} {qty === 1 ? "piece" : "pieces"}</span>
              </div>
              <div className="flex items-center justify-between font-body text-body-sm text-on-surface-secondary tabular-nums" data-design-text-token="body-sm">
                <span>Subtotal</span>
                <span>{formatMoney(price)}</span>
              </div>
              <div className="flex items-center justify-between font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
                <span>Delivery</span>
                <span className="text-navy font-medium">Free (included)</span>
              </div>
            </div>
          )}
        </section>

        <section aria-label="Choose quantity" className="flex flex-col gap-sm">
          <p className="font-label text-label-md text-on-surface" data-design-text-token="label-md">Quantity</p>
          <div className="grid grid-cols-3 gap-sm">
            {QTY_OPTIONS.map((option) => {
              const selected = qty === option.qty;
              return (
                <button
                  key={option.qty}
                  type="button"
                  onClick={() => setQty(option.qty)}
                  className={`rounded-md border p-md text-left transition-colors duration-state-change ${selected ? "border-navy bg-light-blue" : "border-outline-variant bg-surface hover:bg-panel-grey"}`}
                  aria-pressed={selected}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-navy" data-design-text-token="label-md">{option.label}</span>
                    <span className="font-title text-title-sm text-on-surface tabular-nums" data-design-text-token="title-sm">{formatMoney(option.price)}</span>
                    <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">{option.note}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
            Need more than {MAX_QTY}?{" "}
            {whatsappHref ? (
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-navy underline underline-offset-4">Order via WhatsApp</a>
            ) : (
              <span className="text-navy">Contact us for a custom order</span>
            )}
          </p>
        </section>

        <div className="bg-light-blue border border-sky-blue rounded-DEFAULT p-md flex items-start gap-sm">
          <span className="material-symbols-outlined text-[20px] text-navy shrink-0 mt-0.5" aria-hidden="true">
            local_shipping
          </span>
          <p className="font-body text-body-sm text-on-light-blue leading-snug" data-design-text-token="body-sm">
            Preorder - Estimated delivery {deliveryWindow} after payment is verified. Delivery charge included.
          </p>
        </div>

        {apiDown ? (
          <div className="bg-amber-tint border border-amber/30 rounded-DEFAULT p-md flex items-start gap-sm" role="alert">
            <span className="material-symbols-outlined text-[20px] text-amber shrink-0 mt-0.5" aria-hidden="true">warning</span>
            <div className="flex flex-col gap-xs">
              <p className="font-label text-label-md text-on-surface" data-design-text-token="label-md">Connection problem</p>
              <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
                We couldn&apos;t reach the order service. Please check your internet and try submitting again.
              </p>
            </div>
          </div>
        ) : null}

        {submitError && !apiDown ? (
          <div className="bg-[#FEF2F2] border border-error/20 rounded-DEFAULT p-md" role="alert">
            <p className="font-body text-body-sm text-error" data-design-text-token="body-sm">{submitError}</p>
          </div>
        ) : null}

        <form id="checkout-form" onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-lg">
          {/* Honeypot */}
          <div className="absolute -left-[9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="full-name" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Full name
            </label>
            <input
              id="full-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${errors.name ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-outline focus:border-navy focus:ring-navy"}`}
              {...register("name")}
            />
            {errors.name ? (
              <p id="name-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="mobile-number" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Mobile number <span className="text-on-surface-secondary font-normal">(WhatsApp number preferred)</span>
            </label>
            <div
              className={`flex items-center h-[48px] bg-surface rounded-DEFAULT overflow-hidden focus-within:ring-1 ${
                showPhoneError || errors.phone
                  ? "border-2 border-red-600 focus-within:ring-red-600"
                  : "border border-outline focus-within:border-navy focus-within:ring-navy"
              }`}
            >
              <span className="h-full px-md bg-panel-grey border-r border-outline-variant font-label text-label-md text-on-surface flex items-center shrink-0">
                +88
              </span>
              <input
                id="mobile-number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                placeholder="e.g. 01712345678"
                aria-invalid={showPhoneError || !!errors.phone}
                aria-describedby={showPhoneError || errors.phone ? "mobile-error mobile-helper" : "mobile-helper"}
                className="flex-1 h-full px-md bg-transparent border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-0 tabular-nums"
                {...register("phone")}
              />
            </div>
            {(showPhoneError || errors.phone) ? (
              <p id="mobile-error" className="font-body text-caption-xs text-red-600 flex items-center gap-1" data-design-text-token="caption-xs">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                <span>{errors.phone?.message || "Enter a valid 11-digit Bangladeshi number"}</span>
              </p>
            ) : null}
            <p id="mobile-helper" className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
              We&apos;ll send your order updates by WhatsApp
            </p>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="district-select" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              District
            </label>
            <select
              id="district-select"
              aria-invalid={!!errors.district}
              aria-describedby={errors.district ? "district-error" : undefined}
              className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface focus:outline-none focus:ring-1 ${errors.district ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-outline focus:border-navy focus:ring-navy"}`}
              {...register("district")}
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {errors.district ? (
              <p id="district-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.district.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-xs" ref={areaBoxRef}>
            <label htmlFor="area-input" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Area / Thana
            </label>
            <div className="relative">
              <input
                id="area-input"
                type="text"
                placeholder="Search or select your area / thana"
                aria-invalid={!!errors.area}
                aria-describedby={errors.area ? "area-error" : undefined}
                autoComplete="off"
                className={`w-full h-[48px] px-lg pr-10 bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${errors.area ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-outline focus:border-navy focus:ring-navy"}`}
                {...areaReg}
                onFocus={() => setAreaOpen(true)}
                onChange={(e) => {
                  areaReg.onChange(e);
                  setAreaOpen(true);
                }}
                onBlur={(e) => {
                  areaReg.onBlur(e);
                  // delay close so option click can register
                  setTimeout(() => setAreaOpen(false), 120);
                }}
              />
              <button
                type="button"
                aria-label={areaOpen ? "Close area list" : "Open area list"}
                onClick={() => setAreaOpen((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-secondary hover:bg-panel-grey"
              >
                <span className={`material-symbols-outlined text-[20px] transition-transform ${areaOpen ? "rotate-180" : ""}`} aria-hidden="true">expand_more</span>
              </button>

              {areaOpen ? (
                <div className="absolute z-20 mt-1 w-full rounded-md border border-outline-variant bg-surface shadow-soft max-h-56 overflow-y-auto">
                  {filteredAreas.length > 0 ? (
                    <ul role="listbox" aria-label="Area or thana suggestions" className="py-1">
                      {filteredAreas.map((a) => {
                        const selected = a.toLowerCase() === areaValue.trim().toLowerCase();
                        return (
                          <li key={a}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setValue("area", a, { shouldDirty: true, shouldValidate: true });
                                setAreaOpen(false);
                              }}
                              className={`w-full px-lg py-sm text-left font-body text-body-sm transition-colors ${selected ? "bg-light-blue text-navy" : "text-on-surface hover:bg-panel-grey"}`}
                            >
                              {a}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="px-lg py-md font-body text-body-sm text-on-surface-secondary">
                      No match. You can keep typing your area/thana name.
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            {errors.area ? (
              <p id="area-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.area.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="full-address" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Full address
            </label>
            <textarea
              id="full-address"
              rows={3}
              placeholder="House, road, area, landmark"
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? "address-error" : undefined}
              className={`w-full p-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 resize-none ${errors.address ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-outline focus:border-navy focus:ring-navy"}`}
              {...register("address")}
            />
            {errors.address ? (
              <p id="address-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.address.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="order-note" className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
              Order note <span className="text-on-surface-secondary font-normal">(optional)</span>
            </label>
            <input
              id="order-note"
              type="text"
              placeholder="Any delivery instructions or gift note"
              aria-invalid={!!errors.note}
              aria-describedby={errors.note ? "note-error" : undefined}
              className={`w-full h-[48px] px-lg bg-surface border rounded-DEFAULT font-body text-body-md text-on-surface placeholder:text-on-surface-secondary/70 focus:outline-none focus:ring-1 ${errors.note ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-outline focus:border-navy focus:ring-navy"}`}
              {...register("note")}
            />
            {errors.note ? (
              <p id="note-error" className="font-body text-caption-xs text-red-600" data-design-text-token="caption-xs">
                {errors.note.message}
              </p>
            ) : null}
          </div>
        </form>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 w-full border-t border-outline-variant bg-surface/95 shadow-sticky backdrop-blur">
        <div className="mx-auto flex w-full max-w-[430px] items-center justify-between gap-md px-lg py-md md:max-w-3xl lg:max-w-5xl">
          <div className="flex flex-col leading-tight">
            <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
              Total ({qty} {qty === 1 ? "pc" : "pcs"})
            </span>
            <span className="font-title text-title-md text-navy tabular-nums" data-design-text-token="title-md">
              {formatMoney(price)}
            </span>
          </div>
          <button
            type="submit"
            form="checkout-form"
            disabled={isSubmitting}
            className="flex-1 max-w-[220px] h-[48px] bg-navy hover:bg-navy-hover disabled:opacity-70 disabled:cursor-not-allowed text-on-navy rounded-sm font-label text-label-md flex items-center justify-center gap-sm transition-all duration-state-change"
          >
            {isSubmitting ? (
              <>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-on-navy/40 border-t-on-navy" aria-hidden="true" />
                <span data-design-text-token="label-md">Processing...</span>
              </>
            ) : (
              <>
                <span data-design-text-token="label-md">Continue to payment</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
