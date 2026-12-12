"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { track } from "@/lib/track";

type CopyButtonProps = {
  value: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  className?: string;
  iconClassName?: string;
  trackEvent?: "copy_bkash_number" | "copy_order_id";
};

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  ariaLabel,
  className,
  iconClassName,
  trackEvent,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const markCopied = useCallback(() => {
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  }, []);

  const handleCopy = useCallback(async () => {
    let copiedToClipboard = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        copiedToClipboard = true;
      }
    } catch {
      copiedToClipboard = false;
    }

    if (!copiedToClipboard) {
      // Fallback: focus and select the text so it can be copied manually.
      const el = fallbackRef.current;
      if (el) {
        el.focus();
        el.select();
        if (trackEvent) track(trackEvent);
        toast.info("Text selected. Press Ctrl+C to copy.");
        return;
      }
    }

    if (trackEvent) track(trackEvent);
    markCopied();
  }, [markCopied, trackEvent, value]);

  return (
    <span className="inline-flex">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel ?? `${label} ${value}`}
        className={
          className ??
          "min-h-11 px-md py-sm rounded-sm bg-navy hover:bg-navy-hover text-on-navy font-label text-label-sm flex items-center gap-xs shrink-0 transition-colors duration-state-change"
        }
      >
        <span
          className={iconClassName ?? "material-symbols-outlined text-[15px]"}
          aria-hidden="true"
        >
          {copied ? "check" : "content_copy"}
        </span>
        <span data-design-text-token="label-sm">{copied ? copiedLabel : label}</span>
      </button>
      <input
        ref={fallbackRef}
        readOnly
        value={value}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
    </span>
  );
}
