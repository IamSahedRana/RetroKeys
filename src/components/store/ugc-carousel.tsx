"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ASSETS } from "@/lib/assets";

const videos = [
  { src: "/videos/ugc-1.mp4", thumb: ASSETS.ugcThumb1, label: "Video 1" },
  { src: "/videos/ugc-2.mp4", thumb: ASSETS.ugcThumb2, label: "Video 2" },
  { src: "/videos/ugc-3.mp4", thumb: ASSETS.ugcThumb3, label: "Video 3" },
];

export function UgcCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeIndex, setActiveIndex] = useState(1);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const centerCard = (index: number, behavior: ScrollBehavior = "smooth") => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(`[data-ugc-index="${index}"]`);
    if (!card) return;
    const left = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
    track.scrollTo({ left, behavior });
  };

  useEffect(() => {
    // Center middle card on mount like legacy.
    centerCard(1, "auto");
  }, []);

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(videos.length - 1, index));
    setActiveIndex(clamped);
    centerCard(clamped);
  };

  const step = (dir: number) => {
    goTo(activeIndex + dir);
  };

  const closeVideo = () => {
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
    }
    setOpenIndex(null);
  };

  return (
    <section aria-label="Customer videos" className="mt-section relative">
      <div className="relative flex items-center">
        <div
          ref={trackRef}
          id="ugc-track"
          className="w-full flex items-center gap-md overflow-x-auto snap-x snap-mandatory no-scrollbar px-[116px] py-xs scroll-smooth"
        >
          {videos.map((video, index) => (
            <button
              key={video.src}
              type="button"
              data-ugc-index={index}
              onClick={() => setOpenIndex(index)}
              className={`ugc-card w-[160px] h-[280px] shrink-0 snap-center rounded-video overflow-hidden relative bg-backdrop-grey transition-opacity duration-state-change cursor-pointer text-left ${index === activeIndex ? "" : "opacity-75"}`}
              aria-label={`Play ${video.label}`}
            >
              <Image
                src={video.thumb.src}
                alt={video.thumb.alt}
                fill
                sizes="160px"
                className="object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="w-10 h-10 rounded-full bg-navy/65 text-on-navy flex items-center justify-center shadow-soft">
                  <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">play_arrow</span>
                </span>
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous video"
          onClick={() => step(-1)}
          className="absolute left-sm top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-navy/55 text-on-navy flex items-center justify-center z-10"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
        </button>
        <button
          type="button"
          aria-label="Next video"
          onClick={() => step(1)}
          className="absolute right-sm top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-navy/55 text-on-navy flex items-center justify-center z-10"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>

      <div id="ugc-dots" className="flex items-center justify-center gap-sm mt-md">
        {videos.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => goTo(index)}
            aria-label={`Video ${index + 1}`}
            className={index === activeIndex ? "w-2.5 h-2.5 rounded-full bg-navy" : "w-2 h-2 rounded-full bg-outline"}
          />
        ))}
      </div>

      <Dialog open={openIndex !== null} onOpenChange={(open) => { if (!open) closeVideo(); }}>
        <DialogContent
          showCloseButton={false}
          className="max-w-[340px] border-0 bg-transparent p-0 shadow-none"
        >
          <DialogTitle className="sr-only">
            {openIndex !== null ? videos[openIndex].label : "Customer video"}
          </DialogTitle>
          <div className="w-full max-w-[340px] bg-navy rounded-md overflow-hidden shadow-soft flex flex-col">
            <div className="relative aspect-[9/16] max-h-[540px] bg-black">
              {openIndex !== null && (
                <video
                  ref={videoRef}
                  controls
                  playsInline
                  preload="none"
                  className="w-full h-full object-contain"
                  src={videos[openIndex].src}
                />
              )}
              <button
                type="button"
                aria-label="Close video"
                onClick={closeVideo}
                className="absolute top-sm right-sm w-8 h-8 rounded-full bg-navy/80 text-on-navy flex items-center justify-center z-10"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
