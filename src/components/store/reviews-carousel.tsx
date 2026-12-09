"use client";

import { useCallback, useEffect, useState } from "react";
import { type CarouselApi, Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import type { Review } from "@/lib/types";

function Stars({ rating }: { rating: number }) {
  const safe = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <div className="flex items-center gap-xs text-star-gold" aria-label={`${safe} stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <span
          key={index}
          className={`material-symbols-outlined text-[16px] ${index < safe ? "text-star-gold" : "text-outline"}`}
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          star
        </span>
      ))}
    </div>
  );
}

export function ReviewsCarousel({ reviews }: { reviews: Review[] }) {
  const [api, setApi] = useState<CarouselApi>();
  const [progress, setProgress] = useState(0);

  const updateProgress = useCallback((emblaApi: CarouselApi) => {
    if (!emblaApi) return;
    const max = emblaApi.scrollSnapList().length - 1;
    const current = emblaApi.selectedScrollSnap();
    setProgress(max > 0 ? (current / max) * 100 : 0);
  }, []);

  useEffect(() => {
    if (!api) return;
    const onChange = () => updateProgress(api);
    queueMicrotask(onChange);
    api.on("select", onChange);
    api.on("reInit", onChange);
    return () => {
      api.off("select", onChange);
      api.off("reInit", onChange);
    };
  }, [api, updateProgress]);

  return (
    <section id="reviews" aria-label="Customer Feedback" className="mt-section flex flex-col gap-lg">
      <h2 className="font-headline text-headline-lg text-on-surface text-center px-lg" data-design-text-token="headline-lg">Customer Feedback</h2>
      <div className="relative px-lg">
        <Carousel setApi={setApi} opts={{ align: "start", loop: reviews.length > 1 }} className="w-full">
          <CarouselContent className="-ml-md">
            {reviews.map((review, index) => (
              <CarouselItem key={`${review.name}-${review.date}-${index}`} className="basis-auto pl-md">
                <article
                  data-component-id="card-elevated"
                  data-component-type="card"
                  data-component-variant="elevated"
                  className="w-[290px] shrink-0 bg-surface rounded-md p-lg shadow-soft flex flex-col gap-md"
                >
                  {review.photo_url ? (
                    <div className="relative w-full h-[215px] overflow-hidden rounded-DEFAULT bg-backdrop-grey">
                      {/* eslint-disable-next-line @next/next/no-img-element -- review photo URL is dynamic/external */}
                      <img
                        src={review.photo_url}
                        alt={`${review.name} photo`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  ) : null}
                  <Stars rating={review.rating} />
                  <div className="flex items-center gap-sm">
                    <h3 className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">{review.name}</h3>
                    <span className="inline-flex items-center rounded-full bg-success-tint px-sm py-[2px] font-label text-label-sm text-success">
                      Verified buyer
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-secondary" data-design-text-token="body-sm">{review.text}</p>
                  {review.district ? (
                    <p className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">{review.district}</p>
                  ) : null}
                </article>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
        <button
          type="button"
          aria-label="Previous review"
          onClick={() => api?.scrollPrev()}
          className="absolute left-sm top-[123px] -translate-y-1/2 w-[36px] h-[36px] rounded-full bg-navy/70 text-on-navy shadow-soft flex items-center justify-center z-10 hover:bg-navy transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
        </button>
        <button
          type="button"
          aria-label="Next review"
          onClick={() => api?.scrollNext()}
          className="absolute right-sm top-[123px] -translate-y-1/2 w-[36px] h-[36px] rounded-full bg-navy/70 text-on-navy shadow-soft flex items-center justify-center z-10 hover:bg-navy transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>
      <div className="mx-lg h-[3px] bg-outline-variant rounded-full overflow-hidden">
        <div
          className="h-full w-1/3 bg-on-surface-secondary rounded-full transition-transform duration-state-change"
          style={{ transform: `translateX(${progress}%)` }}
        />
      </div>
    </section>
  );
}
