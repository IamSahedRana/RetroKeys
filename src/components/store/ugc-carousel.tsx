"use client";

import { useRef } from "react";

const items = [
  { src: "/videos/ugc-1.gif", label: "Customer video 1" },
  { src: "/videos/ugc-2.gif", label: "Customer video 2" },
  { src: "/videos/ugc-3.gif", label: "Customer video 3" },
];

export function UgcCarousel() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-ugc-card]");
    const amount = (card?.offsetWidth ?? Math.round(el.clientWidth * 0.75)) + 16;
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  };

  return (
    <section aria-label="Customer videos" className="mt-section px-lg md:px-2xl">
      <div className="relative mx-auto md:max-w-[1080px]">
        <button
          type="button"
          aria-label="Previous video"
          onClick={() => scrollByCard("left")}
          className="md:hidden absolute left-1 top-1/2 z-10 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 border border-outline-variant shadow-soft text-navy flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">chevron_left</span>
        </button>

        <div
          ref={scrollerRef}
          className="mx-auto flex gap-md overflow-x-auto snap-x snap-mandatory no-scrollbar px-8 pb-xs md:grid md:grid-cols-3 md:overflow-visible md:max-w-[1080px] md:gap-lg md:px-0"
        >
          {items.map((item) => (
            <figure
              key={item.src}
              data-ugc-card
              className="w-[72vw] max-w-[280px] shrink-0 snap-center mx-auto rounded-video overflow-hidden bg-backdrop-grey border border-outline-variant shadow-soft md:w-full md:max-w-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- GIFs must play as-is without Next image processing */}
              <img
                src={item.src}
                alt={item.label}
                loading="lazy"
                decoding="async"
                className="block w-full h-auto"
              />
            </figure>
          ))}
        </div>

        <button
          type="button"
          aria-label="Next video"
          onClick={() => scrollByCard("right")}
          className="md:hidden absolute right-1 top-1/2 z-10 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 border border-outline-variant shadow-soft text-navy flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>
    </section>
  );
}
