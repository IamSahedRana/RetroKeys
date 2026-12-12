"use client";

import { useEffect, useRef } from "react";
import { track, trackScrollDepth, type TrackMeta } from "@/lib/track";

type TrackEventName =
  | "page_view"
  | "checkout_view"
  | "payment_view";

export function TrackOnMount({
  event,
  meta,
  scrollDepth = false,
}: {
  event: TrackEventName;
  meta?: TrackMeta;
  scrollDepth?: boolean;
}) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    track(event, meta);
  }, [event, meta]);

  useEffect(() => {
    if (!scrollDepth) return;
    const onScroll = () => trackScrollDepth();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrollDepth]);

  return null;
}
