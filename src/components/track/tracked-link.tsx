"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from "react";
import { track, type TrackMeta } from "@/lib/track";

type TrackEventName =
  | "order_now_click"
  | "whatsapp_click";

type Props = ComponentPropsWithoutRef<typeof Link> & {
  event: TrackEventName;
  meta?: TrackMeta;
  children: ReactNode;
};

export function TrackedLink({ event, meta, onClick, children, ...props }: Props) {
  const handleClick: MouseEventHandler<HTMLAnchorElement> = (e) => {
    try {
      track(event, meta);
    } catch {
      // ignore
    }
    onClick?.(e);
  };

  return (
    <Link {...props} onClick={handleClick}>
      {children}
    </Link>
  );
}

type AnchorProps = ComponentPropsWithoutRef<"a"> & {
  event: TrackEventName;
  meta?: TrackMeta;
  children: ReactNode;
};

export function TrackedAnchor({ event, meta, onClick, children, ...props }: AnchorProps) {
  const handleClick: MouseEventHandler<HTMLAnchorElement> = (e) => {
    try {
      track(event, meta);
    } catch {
      // ignore
    }
    onClick?.(e);
  };

  return (
    <a {...props} onClick={handleClick}>
      {children}
    </a>
  );
}
