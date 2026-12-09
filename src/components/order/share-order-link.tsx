"use client";

import { toast } from "sonner";

type Props = {
  orderId: string;
};

export function ShareOrderLink({ orderId }: Props) {
  const handleClick = () => {
    try {
      const url = window.location.href;
      const message = `My RetroKeys order ${orderId}\n${url}`;
      const shareHref = `https://wa.me/?text=${encodeURIComponent(message)}`;
      const opened = window.open(shareHref, "_blank", "noopener,noreferrer");
      if (!opened) {
        toast.error("Please allow pop-ups to open WhatsApp.");
      }
    } catch {
      toast.error("Could not prepare the WhatsApp link. Please try again.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="w-full h-[44px] bg-surface hover:bg-panel-grey border border-outline text-navy rounded-sm font-label text-label-md flex items-center justify-center gap-xs transition-colors duration-state-change"
    >
      <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
        chat
      </span>
      <span data-design-text-token="label-md">Send this link to my WhatsApp</span>
    </button>
  );
}
