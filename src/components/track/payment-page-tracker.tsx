"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/track";

const SUBMITTED_KEY = "rk_pay_submitted";

export function markPaymentSubmitted(orderId: string) {
  try {
    sessionStorage.setItem(`${SUBMITTED_KEY}:${orderId}`, "1");
  } catch {
    // ignore
  }
}

function wasSubmitted(orderId: string) {
  try {
    return sessionStorage.getItem(`${SUBMITTED_KEY}:${orderId}`) === "1";
  } catch {
    return false;
  }
}

export function PaymentPageTracker({ orderId }: { orderId: string }) {
  const leftRef = useRef(false);
  const abandonSentRef = useRef(false);

  useEffect(() => {
    track("payment_view", { order_id_present: true });
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      try {
        if (document.visibilityState === "hidden") {
          leftRef.current = true;
          return;
        }
        if (document.visibilityState === "visible" && leftRef.current) {
          leftRef.current = false;
          if (!wasSubmitted(orderId)) {
            track("app_switch_return", { order_id_present: true });
          }
        }
      } catch {
        // ignore
      }
    };

    const onPageHide = () => {
      try {
        if (abandonSentRef.current) return;
        if (wasSubmitted(orderId)) return;
        abandonSentRef.current = true;
        track("payment_abandon", { order_id_present: true });
      } catch {
        // ignore
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [orderId]);

  return null;
}
