"use client";

import { useState, useSyncExternalStore } from "react";

const IN_APP_PATTERN = /(TikTok|Instagram|FBAN|FBAV|FB_IAB|FB4A|Messenger|Pinterest|Snapchat)/i;

function detectInAppBrowser(userAgent: string): string | null {
  if (/TikTok/i.test(userAgent)) return "TikTok";
  if (/Instagram/i.test(userAgent)) return "Instagram";
  if (/(FBAN|FBAV|FB_IAB|FB4A)/i.test(userAgent)) return "Facebook";
  if (/Messenger/i.test(userAgent)) return "Messenger";
  if (IN_APP_PATTERN.test(userAgent)) return "this app";
  return null;
}

function subscribe() {
  return () => {};
}

function getSnapshot(): string {
  try {
    return navigator.userAgent || "";
  } catch {
    return "";
  }
}

function getServerSnapshot(): string {
  return "";
}

export function InAppHint() {
  const userAgent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [dismissed, setDismissed] = useState(false);
  const appName = userAgent ? detectInAppBrowser(userAgent) : null;

  if (!appName || dismissed) {
    return null;
  }

  return (
    <div
      role="note"
      className="bg-amber-tint border border-amber/20 rounded-DEFAULT p-md flex items-start gap-sm"
    >
      <span
        className="material-symbols-outlined text-[20px] text-amber shrink-0 mt-0.5"
        style={{ fontVariationSettings: "'FILL' 1" }}
        aria-hidden="true"
      >
        open_in_new
      </span>
      <div className="flex flex-col gap-xs min-w-0 flex-1">
        <p className="font-label text-label-md text-on-surface" data-design-text-token="label-md">
          You&apos;re in {appName}&apos;s in-app browser
        </p>
        <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">
          For the smoothest bKash payment, open this page in Chrome or Safari. Tap the menu and
          choose &ldquo;Open in browser&rdquo;.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss in-app browser hint"
        className="w-11 h-11 -mr-xs -mt-xs rounded-full flex items-center justify-center text-on-surface-secondary hover:bg-surface/60 shrink-0"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
}
