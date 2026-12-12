"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { type CarouselApi, Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { ASSETS } from "@/lib/assets";
import { track } from "@/lib/track";

const slides = [
  { ...ASSETS.hero01, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero02, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero03, fit: "cover" as const, bg: "" },
  { ...ASSETS.hero04, fit: "cover" as const, bg: "" },
  { ...ASSETS.hero05, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero06, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero07, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero08, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero09, fit: "contain" as const, bg: "bg-surface" },
  { ...ASSETS.hero10, fit: "contain" as const, bg: "bg-surface" },
];

export function HeroGallery() {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const readyRef = useRef(false);

  const onSelect = useCallback((emblaApi: CarouselApi) => {
    if (!emblaApi) return;
    const index = emblaApi.selectedScrollSnap();
    setSelected(index);
    if (readyRef.current) {
      track("gallery_swipe", { index });
    }
  }, []);

  useEffect(() => {
    if (!api) return;
    const handleSelect = () => onSelect(api);
    queueMicrotask(() => {
      handleSelect();
      readyRef.current = true;
    });
    api.on("select", handleSelect);
    api.on("reInit", handleSelect);
    return () => {
      api.off("select", handleSelect);
      api.off("reInit", handleSelect);
    };
  }, [api, onSelect]);

  const goTo = (index: number) => {
    api?.scrollTo(index);
  };

  return (
    <section aria-label="Product gallery" className="w-full">
      <div className="relative w-full h-[330px] md:h-[460px] lg:h-[560px] bg-backdrop-grey overflow-hidden">
        <Carousel setApi={setApi} opts={{ loop: true, align: "start" }} className="h-full w-full [&>div]:h-full">
          <CarouselContent className="ml-0 h-full">
            {slides.map((slide, index) => (
              <CarouselItem key={slide.src + index} className="h-full basis-full pl-0">
                <div className={`relative h-full w-full shrink-0 ${slide.bg}`}>
                  <Image
                    src={slide.src}
                    alt={slide.alt}
                    fill
                    priority={index === 0}
                    sizes="(min-width: 1024px) 55vw, (min-width: 768px) 100vw, 100vw"
                    className={slide.fit === "contain" ? "object-contain" : "object-cover"}
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        <button
          type="button"
          aria-label="Previous image"
          onClick={() => api?.scrollPrev()}
          className="absolute left-sm top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-navy/60 text-on-navy flex items-center justify-center z-10"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
        </button>
        <button
          type="button"
          aria-label="Next image"
          onClick={() => api?.scrollNext()}
          className="absolute right-sm top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-navy/60 text-on-navy flex items-center justify-center z-10"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>

      <div id="hero-dots" className="flex items-center justify-center gap-0 py-xs">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => goTo(index)}
            aria-label={`Slide ${index + 1}`}
            aria-current={index === selected ? "true" : undefined}
            className="flex h-11 w-5 items-center justify-center"
          >
            <span className={index === selected ? "h-2 w-2 rounded-full bg-navy" : "h-1.5 w-1.5 rounded-full bg-outline"} />
          </button>
        ))}
      </div>

      <div className="relative px-lg flex items-center">
        <button
          type="button"
          aria-label="Scroll thumbnails left"
          onClick={() => {
            const el = document.getElementById("thumb-strip");
            el?.scrollBy({ left: -140, behavior: "smooth" });
          }}
          className="w-11 h-11 shrink-0 flex items-center justify-center text-navy"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
        </button>
        <div id="thumb-strip" className="flex items-center gap-sm overflow-x-auto no-scrollbar py-xs flex-1">
          {slides.map((slide, index) => (
            <button
              key={`thumb-${slide.src}-${index}`}
              type="button"
              onClick={() => goTo(index)}
              className={
                index === selected
                  ? "thumb-btn w-[60px] h-[60px] shrink-0 rounded-thumb overflow-hidden border-2 border-navy relative"
                  : "thumb-btn w-[60px] h-[60px] shrink-0 rounded-thumb overflow-hidden border border-outline-variant relative"
              }
            >
              <Image
                src={slide.src}
                alt={`Thumbnail ${index + 1}`}
                fill
                sizes="60px"
                className={slide.fit === "contain" ? "object-contain bg-surface" : "object-cover"}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Scroll thumbnails right"
          onClick={() => {
            const el = document.getElementById("thumb-strip");
            el?.scrollBy({ left: 140, behavior: "smooth" });
          }}
          className="w-11 h-11 shrink-0 flex items-center justify-center text-navy"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>
    </section>
  );
}
