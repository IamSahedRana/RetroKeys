"use client";

const items = [
  { src: "/videos/ugc-1.gif", label: "Customer video 1" },
  { src: "/videos/ugc-2.gif", label: "Customer video 2" },
  { src: "/videos/ugc-3.gif", label: "Customer video 3" },
];

export function UgcCarousel() {
  return (
    <section aria-label="Customer videos" className="mt-section px-lg md:px-2xl">
      <div className="mx-auto flex gap-md overflow-x-auto snap-x snap-mandatory no-scrollbar pb-xs md:grid md:grid-cols-3 md:overflow-visible md:max-w-[1080px] md:gap-lg">
        {items.map((item) => (
          <figure
            key={item.src}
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
    </section>
  );
}
