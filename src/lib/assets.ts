export type Asset = {
  src: string;
  alt: string;
};

export const ASSETS = {
  hero01: {
    src: "/images/hero-01.jpg",
    alt: "Burgundy and baby-blue Retro Audio recorder keychains — Buy 1 get 1 FREE",
  } as const satisfies Asset,
  hero02: {
    src: "/images/hero-02.jpg",
    alt: "Sound Recorder — up to 15 sec",
  } as const satisfies Asset,
  hero03: {
    src: "/images/hero-03.jpg",
    alt: "Burgundy and baby-blue Retro Audio recorder keychains",
  } as const satisfies Asset,
  hero04: {
    src: "/images/hero-04.jpg",
    alt: "Blue recorder inside bulk plastic packs",
  } as const satisfies Asset,
  hero05: {
    src: "/images/hero-05.jpg",
    alt: "Retro Audio recorder dimensions: 5.5cm x 4.1cm x 2.2cm",
  } as const satisfies Asset,
  hero06: {
    src: "/images/hero-06.jpg",
    alt: "Long press to record",
  } as const satisfies Asset,
  hero07: {
    src: "/images/hero-07.jpg",
    alt: "Click to play audio",
  } as const satisfies Asset,
  hero08: {
    src: "/images/hero-08.jpg",
    alt: "Burgundy Retro Audio recorder front view",
  } as const satisfies Asset,
  hero09: {
    src: "/images/hero-09.jpg",
    alt: "Baby-blue Retro Audio recorder angled view",
  } as const satisfies Asset,
  hero10: {
    src: "/images/hero-10.jpg",
    alt: "Key chain, cassette, and retro recorder parts diagram",
  } as const satisfies Asset,
  howRecord: {
    src: "/images/hero-06.jpg",
    alt: "Long press to record",
  } as const satisfies Asset,
  howPlay: {
    src: "/images/hero-07.jpg",
    alt: "Click to play audio",
  } as const satisfies Asset,
  compact: {
    src: "/images/hero-10.jpg",
    alt: "Key chain, cassette, and retro recorder parts diagram",
  } as const satisfies Asset,
  ugcThumb1: {
    src: "/images/ugc-thumb-1.jpg",
    alt: "Customer video 1",
  } as const satisfies Asset,
  ugcThumb2: {
    src: "/images/ugc-thumb-2.jpg",
    alt: "Customer video 2",
  } as const satisfies Asset,
  ugcThumb3: {
    src: "/images/ugc-thumb-3.jpg",
    alt: "Customer video 3",
  } as const satisfies Asset,
  design: {
    src: "/images/hero-08.jpg",
    alt: "Burgundy and baby-blue Retro Audio recorders studio view",
  } as const satisfies Asset,
  gift: {
    src: "/images/hero-03.jpg",
    alt: "Burgundy and baby-blue cassette recorders studio view",
  } as const satisfies Asset,
  productThumb: {
    src: "/images/product-thumb.jpg",
    alt: "Retro Audio recorder",
  } as const satisfies Asset,
} as const;

export type AssetName = keyof typeof ASSETS;
