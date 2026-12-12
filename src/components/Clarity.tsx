"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

function loadClarity(id: string) {
  try {
    if (typeof window === "undefined") return;
    if (window.clarity) return;
    if (document.getElementById("clarity-script")) return;

    (function (c: Window, l: Document, a: string, r: string, i: string) {
      const w = c as unknown as Record<string, unknown>;
      w[a] =
        w[a] ||
        function (...args: unknown[]) {
          const fn = w[a] as unknown as { q?: unknown[][] };
          (fn.q = fn.q || []).push(args);
        };
      const t = l.createElement(r) as HTMLScriptElement;
      t.async = true;
      t.id = "clarity-script";
      t.src = "https://www.clarity.ms/tag/" + i;
      const y = l.getElementsByTagName(r)[0];
      y?.parentNode?.insertBefore(t, y);
    })(window, document, "clarity", "script", id);
  } catch {
    // never throw
  }
}

export function Clarity() {
  useEffect(() => {
    try {
      if (!CLARITY_ID) return;
      if (typeof window === "undefined") return;

      let done = false;
      const run = () => {
        if (done) return;
        done = true;
        cleanup();
        loadClarity(CLARITY_ID);
      };

      const cleanup = () => {
        window.removeEventListener("pointerdown", run);
        window.removeEventListener("keydown", run);
        window.removeEventListener("scroll", run);
        window.removeEventListener("touchstart", run);
      };

      window.addEventListener("pointerdown", run, { passive: true, once: true });
      window.addEventListener("keydown", run, { once: true });
      window.addEventListener("scroll", run, { passive: true, once: true });
      window.addEventListener("touchstart", run, { passive: true, once: true });

      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (typeof idle === "function") {
        idle(run, { timeout: 3000 });
      } else {
        window.setTimeout(run, 3000);
      }

      return cleanup;
    } catch {
      // never throw
    }
  }, []);

  return null;
}
