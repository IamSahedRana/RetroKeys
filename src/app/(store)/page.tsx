import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { getStoreConfig } from "@/lib/config";
import { getReviews } from "@/lib/sheets";
import { getVariantContent } from "@/lib/variant";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";
import { ASSETS } from "@/lib/assets";
import { PRICE_BY_QTY } from "@/lib/pricing";
import { HeroGallery } from "@/components/store/hero-gallery";
import { UgcCarousel } from "@/components/store/ugc-carousel";
import { ReviewsCarousel } from "@/components/store/reviews-carousel";
import { StarDisplay } from "@/components/store/star-display";
import { DarkFaqAccordion, InfoAccordion, PlusFaqAccordion } from "@/components/store/accordions";
import { StickyElements } from "@/components/store/sticky-elements";
import { TrackOrderForm } from "@/components/store/track-order-form";
import { TrackOnMount } from "@/components/track/track-on-mount";
import { TrackedAnchor, TrackedLink } from "@/components/track/tracked-link";

// Data revalidation is handled by cached Sheets reads (revalidate: 60).

export const metadata: Metadata = {
  title: "Retro Audio recorder - RetroKeys",
  description: "Retro Audio recorder keychain. Record and play your own voice message.",
};

function formatTk(amount: number): string {
  return `${amount} Tk`;
}

function normalizeWaNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `880${digits.slice(1)}`;
  return digits;
}

function buildWhatsAppHref(number: string, message: string): string {
  const normalized = normalizeWaNumber(number);
  if (!normalized) return "";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export default async function HomePage() {
  await connection();
  const cookieStore = await cookies();
  const [config, reviewsData] = await Promise.all([
    getStoreConfig(),
    getReviews().catch(() => null),
  ]);

  const variant = await getVariantContent(cookieStore, config);
  const reviews = reviewsData?.reviews ?? [];
  const stats = reviewsData?.stats ?? null;
  const showReviews = Boolean(stats && stats.approved_count >= 3 && reviews.length > 0);
  const showRatingLine = Boolean(
    stats && stats.approved_count >= 3 && stats.avg_rating > 0 && reviews.length > 0,
  );
  const showDeliveredPill = Boolean(stats && stats.delivered_count > 0);
  const showBatchAvailability = Boolean(config.batchLabel.trim() && stats && stats.units_available > 0);
  const offerDeadlineDate = config.offerDeadline ? new Date(config.offerDeadline) : null;
  // eslint-disable-next-line react-hooks/purity -- server-side comparison against current time to gate an expired deadline
  const now = Date.now();
  const showOfferDeadline = Boolean(
    offerDeadlineDate && !Number.isNaN(offerDeadlineDate.getTime()) && offerDeadlineDate.getTime() > now,
  );
  const showOrdersThisWeek = Boolean(stats && stats.orders_this_week >= 5);

  const whatsappMessage = `Hi RetroKeys, I want to order the ${SITE.productName}. Please share the available options.`;
  const whatsappHref = buildWhatsAppHref(config.whatsappNumber, whatsappMessage);

  const marqueeText = config.marqueeText;
  const showSecondMarquee = Boolean(config.promoMarquee.trim());

  return (
    <>
      {/* 1. ANNOUNCEMENT MARQUEE */}
      {marqueeText ? (
        <div className="w-full h-[40px] bg-navy text-on-navy overflow-hidden flex items-center">
          <div className="marquee-track">
            <span className="font-label text-label-md px-xl whitespace-nowrap" data-design-text-token="label-md">{marqueeText}</span>
            <span className="font-label text-label-md px-xl whitespace-nowrap" data-design-text-token="label-md">{marqueeText}</span>
            <span className="font-label text-label-md px-xl whitespace-nowrap" data-design-text-token="label-md">{marqueeText}</span>
            <span className="font-label text-label-md px-xl whitespace-nowrap" data-design-text-token="label-md">{marqueeText}</span>
          </div>
        </div>
      ) : null}

      {/* 2. HEADER */}
      <header className="w-full border-b border-outline-variant bg-surface">
        <div className="mx-auto flex h-[64px] w-full max-w-[1280px] items-center justify-between px-lg md:px-2xl">
          <a href="#top" className="font-brand text-brand-wordmark text-navy" data-design-text-token="brand-wordmark">{SITE.name}</a>
          <Link href={ROUTES.track} className="bg-light-blue border border-sky-blue text-navy rounded-full px-md py-xs inline-flex items-center gap-xs hover:bg-sky-blue/20 transition-colors duration-state-change">
            <span className="material-symbols-outlined text-[18px] text-navy animate-truck" aria-hidden="true">local_shipping</span>
            <span className="font-label text-label-md text-navy whitespace-nowrap" data-design-text-token="label-md">Track Order</span>
          </Link>
        </div>
      </header>

      <main id="top" className="mx-auto flex w-full max-w-[1280px] flex-col pb-[88px]">
        <TrackOnMount event="page_view" meta={{ page: "home" }} scrollDepth />

        <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-2xl lg:items-start lg:px-2xl lg:pt-xl">
          {/* 3. HERO GALLERY */}
          <div className="lg:sticky lg:top-md">
            <HeroGallery />
          </div>

          {/* 4. PRODUCT INFO */}
          <section id="product-info" className="px-lg pt-lg lg:px-0 lg:pt-0 lg:max-w-[560px] flex flex-col gap-md">
          {/* Rating */}
          {showRatingLine && stats ? (
            <div className="flex items-center gap-xs">
              <StarDisplay rating={stats.avg_rating} />
              <span className="font-label text-label-md text-on-surface-secondary" data-design-text-token="label-md">
                {stats.avg_rating.toFixed(1)} - {stats.approved_count} Reviews
              </span>
            </div>
          ) : null}

          {/* H1 */}
          <h1 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">{variant.headline}</h1>

          {/* 3 checklist rows */}
          <ul className="flex flex-col gap-sm">
            <li className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-[15px] text-navy" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">check_circle</span>
              <span className="font-body text-body-sm text-on-surface" data-design-text-token="body-sm">Instant Voice Memos Anytime</span>
            </li>
            <li className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-[15px] text-navy" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">check_circle</span>
              <span className="font-body text-body-sm text-on-surface" data-design-text-token="body-sm">Nostalgic retro design</span>
            </li>
            <li className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-[15px] text-navy" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">check_circle</span>
              <span className="font-body text-body-sm text-on-surface" data-design-text-token="body-sm">Perfect Gift for Any Occasion</span>
            </li>
          </ul>

          {/* Divider heading: BUNDLE & SAVE */}
          <div className="flex items-center gap-sm pt-xs">
            <div className="flex-1 h-[1.5px] bg-sky-blue"></div>
            <span className="font-label text-label-sm text-on-surface uppercase" data-design-text-token="label-sm">BUNDLE &amp; SAVE</span>
            <div className="flex-1 h-[1.5px] bg-sky-blue"></div>
          </div>

          {/* Bundle Card */}
          <div className="flex flex-col gap-sm" aria-label="Pricing options">
            <div className="grid grid-cols-1 gap-sm">
              <div className="w-full rounded-DEFAULT border-2 border-sky-blue bg-light-blue px-lg py-md flex items-center justify-between gap-md">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-on-light-blue" data-design-text-token="label-lg">1 piece</span>
                  <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">Standard price</span>
                </div>
                <span className="font-title text-title-md text-navy tabular-nums" data-design-text-token="title-md">{formatTk(PRICE_BY_QTY[1])}</span>
              </div>
              <div className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-lg py-md flex items-center justify-between gap-md">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">2 pieces</span>
                  <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">Free delivery</span>
                </div>
                <span className="font-title text-title-md text-navy tabular-nums" data-design-text-token="title-md">{formatTk(PRICE_BY_QTY[2])}</span>
              </div>
              <div className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-lg py-md flex items-center justify-between gap-md">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">3 pieces</span>
                  <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">Best value</span>
                </div>
                <span className="font-title text-title-md text-navy tabular-nums" data-design-text-token="title-md">{formatTk(PRICE_BY_QTY[3])}</span>
              </div>
            </div>
            <p className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">
              Need more than 3?{" "}
              {whatsappHref ? (
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-navy underline underline-offset-4">Order via WhatsApp</a>
              ) : (
                <span className="text-navy">Contact us for a custom order</span>
              )}
              .
            </p>
          </div>

          {showBatchAvailability || showOfferDeadline || showOrdersThisWeek ? (
            <div className="flex flex-wrap gap-xs">
              {showBatchAvailability && stats ? (
                <span className="inline-flex items-center gap-xs rounded-full bg-panel-grey border border-outline-variant px-md py-xs font-label text-label-sm text-navy">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">inventory_2</span>
                  <span>{config.batchLabel} · {stats.units_available} left</span>
                </span>
              ) : null}
              {showOrdersThisWeek && stats ? (
                <span className="inline-flex items-center gap-xs rounded-full bg-panel-grey border border-outline-variant px-md py-xs font-label text-label-sm text-navy">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">trending_up</span>
                  <span>{stats.orders_this_week} orders this week</span>
                </span>
              ) : null}
              {showOfferDeadline && offerDeadlineDate ? (
                <span className="inline-flex items-center gap-xs rounded-full bg-amber-tint border border-amber/20 px-md py-xs font-label text-label-sm text-on-surface">
                  <span className="material-symbols-outlined text-[14px] text-amber" aria-hidden="true">schedule</span>
                  <span>
                    Offer ends{" "}
                    {offerDeadlineDate.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </span>
              ) : null}
            </div>
          ) : null}

          {/* Primary CTA: ORDER NOW + WhatsApp Order CTA */}
          <div id="hero-buy-buttons" className="flex flex-col gap-sm pt-xs">
            <TrackedLink
              href={ROUTES.checkout}
              event="order_now_click"
              meta={{ position: "hero" }}
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              className="w-full min-h-12 px-2xl bg-navy hover:bg-navy-hover text-on-navy rounded-sm uppercase font-label text-label-lg flex items-center justify-center transition-colors duration-state-change ease-state-change"
            >
              <span data-design-text-token="label-lg">{variant.ctaText}</span>
            </TrackedLink>

            {whatsappHref ? (
              <>
                <TrackedAnchor
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  event="whatsapp_click"
                  meta={{ position: "hero" }}
                  className="w-full min-h-12 px-lg bg-surface hover:bg-success-tint border-2 border-success text-success rounded-sm flex items-center justify-center gap-sm transition-colors duration-state-change ease-state-change"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="shrink-0" aria-hidden="true">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.04 14.69 2 12.04 2ZM17.6 15.93C17.36 16.6 16.21 17.21 15.67 17.29C15.17 17.36 14.54 17.39 13.84 17.17C13.42 17.04 12.88 16.86 12.19 16.56C9.3 15.31 7.41 12.4 7.26 12.2C7.12 12.01 6.08 10.63 6.08 9.2C6.08 7.77 6.83 7.07 7.1 6.78C7.37 6.49 7.68 6.42 7.88 6.42C8.08 6.42 8.27 6.42 8.44 6.43C8.62 6.44 8.86 6.36 9.1 6.94C9.34 7.53 9.93 8.97 10 9.11C10.07 9.25 10.12 9.42 10.02 9.61C9.92 9.81 9.87 9.93 9.73 10.09C9.59 10.25 9.44 10.45 9.31 10.58C9.17 10.72 9.03 10.87 9.19 11.14C9.35 11.41 9.9 12.31 10.71 13.03C11.75 13.96 12.63 14.25 12.91 14.39C13.19 14.53 13.35 14.51 13.52 14.32C13.69 14.13 14.24 13.48 14.43 13.19C14.62 12.9 14.81 12.95 15.08 13.05C15.35 13.15 16.79 13.86 17.08 14C17.37 14.15 17.56 14.22 17.63 14.34C17.71 14.46 17.71 15.05 17.6 15.93Z" />
                  </svg>
                  <span className="font-label text-label-lg uppercase" data-design-text-token="label-lg">ORDER VIA WHATSAPP</span>
                </TrackedAnchor>
                <p className="font-body text-caption-xs text-on-surface-secondary text-center" data-design-text-token="caption-xs">Or tap above to order directly via WhatsApp message</p>
              </>
            ) : null}
          </div>

          {/* Animated Free Delivery Micro-Trust Line */}
          <div className="w-full py-xs flex items-center justify-center gap-xs text-on-surface-secondary">
            <span className="material-symbols-outlined text-[16px] text-navy animate-truck" aria-hidden="true">local_shipping</span>
            <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">Free delivery - No extra shipping charge</span>
          </div>

          {/* Thin grey divider */}
          <hr className="border-outline-variant my-xs" />

          {/* Social-proof pill */}
          {showDeliveredPill && stats ? (
            <div className="flex justify-center">
              <div className="bg-light-blue rounded-full px-xl py-sm inline-flex items-center gap-md">
                <div className="flex flex-col leading-tight">
                  <span className="font-title text-title-sm text-on-light-blue tabular-nums" data-design-text-token="title-sm">
                    {stats.delivered_count} {stats.delivered_count === 1 ? "order" : "orders"}
                  </span>
                  <span className="font-body text-caption-xs text-on-surface-secondary" data-design-text-token="caption-xs">Delivered</span>
                </div>
              </div>
            </div>
          ) : null}
        </section>
        </div>

        {/* 5. UGC VIDEO CAROUSEL */}
        <UgcCarousel />

        {/* 6. SECOND MARQUEE */}
        {showSecondMarquee ? (
          <div className="mt-section w-full h-[48px] bg-navy text-on-navy overflow-hidden flex items-center">
            <div className="marquee-track">
              <span className="font-title text-title-md px-xl whitespace-nowrap" data-design-text-token="title-md">{config.promoMarquee}</span>
              <span className="font-title text-title-md px-xl whitespace-nowrap" data-design-text-token="title-md">{config.promoMarquee}</span>
              <span className="font-title text-title-md px-xl whitespace-nowrap" data-design-text-token="title-md">{config.promoMarquee}</span>
              <span className="font-title text-title-md px-xl whitespace-nowrap" data-design-text-token="title-md">{config.promoMarquee}</span>
            </div>
          </div>
        ) : null}

        {/* 7. INFO ACCORDION PANEL */}
        <section aria-label="Product details" className="mt-section mx-lg bg-panel-grey rounded-lg p-md flex flex-col">
          <InfoAccordion
            items={[
              {
                icon: "inventory_2",
                title: "What's in the Box ( Free gift )",
                content: (
                  <>
                    <p data-design-text-token="body-sm">Inside the package you will receive :</p>
                    <ul className="list-disc pl-lg">
                      <li>1 × Retro music recorder</li>
                    </ul>
                    <p data-design-text-token="body-sm">and as a special bonus:</p>
                    <ul className="list-disc pl-lg">
                      <li>1 Free Keychain attached 🎁</li>
                      <li>1 Free surprise gift ( on order above Tk 1999 ) 🎁</li>
                    </ul>
                  </>
                ),
              },
              {
                icon: "straighten",
                title: "Sizing information",
                content: (
                  <>
                    <p data-design-text-token="body-sm">Dimensions are mentioned below :</p>
                    <ul className="list-disc pl-lg tabular-nums">
                      <li>Length : 5.5 cm</li>
                      <li>Height : 4.1 cm</li>
                      <li>Breadth : 2.2 cm</li>
                    </ul>
                  </>
                ),
              },
              {
                icon: "local_shipping",
                title: "Insured & trackable Shipping",
                content: (
                  <>
                    <p data-design-text-token="body-sm">Your order will be processed within 24 to 48 business hours after payment is verified.</p>
                    <p data-design-text-token="body-sm">Once shipped, you will receive a tracking code so you can follow your package at every step until it arrives at your door.</p>
                    <p data-design-text-token="body-sm">All orders are fully insured, giving you complete peace of mind from the moment you place your order until it is safely delivered.</p>
                    <p data-design-text-token="body-sm">The estimated delivery time is {config.deliveryWindow} days, depending on your location.</p>
                  </>
                ),
              },
            ]}
          />
        </section>

        {/* 8. FEATURE BLOCKS (a, b, c) */}
        <section aria-label="How it works" className="mt-section px-lg md:px-2xl md:px-2xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-section">
          {/* a) How to record audio ? */}
          <div className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">How to record audio ?</h2>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty" data-design-text-token="body-md">Simply press and hold the record button and speak your message (up to 15 seconds), then release to stop.</p>
            <div className="relative w-full rounded-md overflow-hidden bg-surface border border-outline-variant">
              <Image src={ASSETS.howRecord.src} alt={ASSETS.howRecord.alt} width={350} height={280} className="w-full h-[280px] object-contain" loading="lazy" />
            </div>
          </div>

          {/* b) How to play audio ? */}
          <div className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">How to play audio ?</h2>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty" data-design-text-token="body-md">Press the play button once to instantly replay your recorded audio.</p>
            <div className="relative w-full rounded-md overflow-hidden bg-surface border border-outline-variant">
              <Image src={ASSETS.howPlay.src} alt={ASSETS.howPlay.alt} width={350} height={280} className="w-full h-[280px] object-contain" loading="lazy" />
            </div>
          </div>

          {/* c) Compact & Pocket Sized (image first) */}
          <div className="flex flex-col gap-md">
            <div className="relative w-full rounded-md overflow-hidden bg-surface border border-outline-variant">
              <Image src={ASSETS.compact.src} alt={ASSETS.compact.alt} width={350} height={300} className="w-full h-[300px] object-contain" loading="lazy" />
            </div>
            <h2 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">Compact &amp; Pocket Sized</h2>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty" data-design-text-token="body-md">Small enough to fit in your palm, this lightweight mini recorder clips onto your keys or bag effortlessly, making it the perfect grab-and-go gadget for everyday use without any added bulk!</p>
          </div>
        </section>

        {/* 9. CUSTOMER FEEDBACK */}
        {showReviews ? <ReviewsCarousel reviews={reviews} /> : null}

        {/* 10. DARK FAQ BAND */}
        <section aria-label="Quick FAQ" className="mt-section relative w-full">
          <svg viewBox="0 0 390 36" className="w-full block -mb-px" preserveAspectRatio="none">
            <path d="M0,12 C95,32 280,0 390,18 L390,36 L0,36 Z" fill="#9CA3AF" fillOpacity="0.35"></path>
            <path d="M0,20 C110,2 260,34 390,14 L390,36 L0,36 Z" fill="#1F2937"></path>
          </svg>

          <div className="bg-navy text-on-navy px-lg py-lg">
            <DarkFaqAccordion
              items={[
                {
                  question: "Does it come with a battery?",
                  answer: "Yes, it comes with a built-in battery, so you can use it directly after removing the white strap.",
                },
                {
                  question: "How long can I record audio?",
                  answer: "You can record up to 10–15 seconds of audio at a time — perfect for short messages, reminders, or fun voice notes.",
                },
                {
                  question: "Can I re-record multiple times?",
                  answer: "Yes! You can record unlimited times, but your new recording will replace the previous one.",
                },
              ]}
            />
          </div>

          <svg viewBox="0 0 390 36" className="w-full block -mt-px" preserveAspectRatio="none">
            <path d="M0,24 C100,4 280,34 390,16 L390,0 L0,0 Z" fill="#9CA3AF" fillOpacity="0.35"></path>
            <path d="M0,16 C120,34 270,2 390,22 L390,0 L0,0 Z" fill="#1F2937"></path>
          </svg>
        </section>

        {/* 11. FEATURE BLOCKS continued (d, e) */}
        <section aria-label="Design and gifting" className="mt-section px-lg md:px-2xl grid grid-cols-1 md:grid-cols-2 gap-section">
          <div className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">Minimal, retro design</h2>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty" data-design-text-token="body-md">Styled after the iconic classic cassette player, this charming little keychain brings a wave of nostalgia with its clean, minimalist look. The soft baby blue finish, retro typography, and vintage cassette detailing make it a timeless accessory that stands out from the crowd</p>
            <Image src={ASSETS.design.src} alt={ASSETS.design.alt} width={350} height={260} className="w-full h-[260px] object-cover rounded-md" loading="lazy" />
          </div>

          <div className="flex flex-col gap-md">
            <Image src={ASSETS.gift.src} alt={ASSETS.gift.alt} width={350} height={260} className="w-full h-[260px] object-cover rounded-md" loading="lazy" />
            <h2 className="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">Perfect Gift Idea</h2>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty" data-design-text-token="body-md">Whether it&apos;s for a music lover, a nostalgia enthusiast, or just someone who loves unique accessories, this retro mini recorder makes for a thoughtful and fun gift for any occasion.</p>
          </div>
        </section>

        {/* 12. COMPARISON TABLE */}
        <section aria-label="Comparison" className="mt-section px-lg md:px-2xl flex justify-center">
          <div className="w-full max-w-[720px] grid grid-cols-[1.35fr_0.95fr_0.7fr] items-stretch gap-sm">
            <div className="flex flex-col">
              <div className="h-[64px]"></div>
              <div className="bg-surface rounded-md shadow-soft flex-1 grid grid-rows-3 divide-y divide-outline-variant px-sm">
                <div className="flex items-center justify-center text-center py-md">
                  <span className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">Authentic product guarantee</span>
                </div>
                <div className="flex items-center justify-center text-center py-md">
                  <span className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">Fast delivery &amp; easy shipping</span>
                </div>
                <div className="flex items-center justify-center text-center py-md">
                  <span className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">Quick customer support</span>
                </div>
              </div>
            </div>

            <div className="bg-navy text-on-navy rounded-full py-lg px-sm flex flex-col">
              <div className="h-[48px] flex flex-col items-center justify-center leading-none mb-xs">
                <span className="font-brand text-[16px] font-bold">Retro</span>
                <span className="font-brand text-[16px] font-bold">Keys</span>
              </div>
              <div className="flex-1 grid grid-rows-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full bg-sky-blue flex items-center justify-center">
                      <svg className="w-4 h-4 text-on-navy" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col">
              <div className="h-[64px] flex items-center justify-center">
                <span className="font-title text-title-sm text-on-surface" data-design-text-token="title-sm">Others</span>
              </div>
              <div className="flex-1 grid grid-rows-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-center">
                    <span className="font-headline text-title-md text-on-surface" aria-label="No">✕</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 13. FAQ CARD */}
        <section id="faq-card" aria-label="Get the Details Before You buy" className="mt-section mx-lg bg-panel-grey rounded-lg p-xl flex flex-col gap-lg">
          <h2 className="font-headline text-headline-md text-on-panel-grey text-center text-balance" data-design-text-token="headline-md">Get the Details Before You buy</h2>
          <PlusFaqAccordion
            items={[
              {
                question: "Is the sound quality actually good?",
                answer: "For such a small device, the audio is surprisingly clear, especially when you speak close to the mic.",
              },
              {
                question: "Is it complicated to use?",
                answer: "No learning curve. Within 10 seconds you'll figure it out— super simple controls.",
              },
              {
                question: "Is it worth buying over a normal keychain?",
                answer: "Normal keychains = boring / This = functional + emotional + aesthetic / So yes, it's not just holding keys, it's creating an experience.",
              },
              {
                question: "Why are people buying this right now?",
                answer: "Because it hits 3 things together: Nostalgia, Functional gadget, Aesthetic trend",
              },
            ]}
          />
        </section>

      </main>

      {/* 15. FOOTER */}
      <footer className="mt-section relative w-full">
        <svg viewBox="0 0 390 36" className="w-full block -mb-px" preserveAspectRatio="none">
          <path d="M0,12 C95,32 280,0 390,18 L390,36 L0,36 Z" fill="#9CA3AF" fillOpacity="0.35"></path>
          <path d="M0,20 C110,2 260,34 390,14 L390,36 L0,36 Z" fill="#1F2937"></path>
        </svg>

        <div className="bg-navy text-on-navy px-lg pt-lg pb-[104px] flex flex-col gap-lg">
          <div className="flex flex-col gap-sm">
            <h2 className="font-headline text-headline-md text-on-navy" data-design-text-token="headline-md">Quick links</h2>
            <nav aria-label="Quick links" className="flex flex-col gap-xs">
              <Link href={ROUTES.policy("privacy-policy")} className="font-body text-body-sm text-on-navy/90 underline-offset-4 hover:underline" data-design-text-token="body-sm">Privacy policy</Link>
              <Link href={ROUTES.policy("refund-policy")} className="font-body text-body-sm text-on-navy/90 underline-offset-4 hover:underline" data-design-text-token="body-sm">Refund policy</Link>
              <Link href={ROUTES.policy("terms-of-service")} className="font-body text-body-sm text-on-navy/90 underline-offset-4 hover:underline" data-design-text-token="body-sm">Terms of service</Link>
              <Link href={ROUTES.policy("shipping-policy")} className="font-body text-body-sm text-on-navy/90 underline-offset-4 hover:underline" data-design-text-token="body-sm">Shipping policy</Link>
              <Link href={ROUTES.policy("contact-information")} className="font-body text-body-sm text-on-navy/90 underline-offset-4 hover:underline" data-design-text-token="body-sm">Contact information</Link>
            </nav>
          </div>

          <div className="flex flex-col gap-xs">
            <a href={`mailto:${SITE.supportEmail}`} className="font-title text-title-sm text-on-navy underline-offset-4 hover:underline" data-design-text-token="title-sm">{SITE.supportEmail}</a>
            <p className="font-body text-body-sm text-on-navy/90" data-design-text-token="body-sm">{SITE.supportHours}</p>
          </div>

          <div id="order-tracking" className="flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-on-navy" data-design-text-token="headline-md">Order tracking ID</h2>
            <p className="font-body text-body-sm text-on-navy/90 text-balance" data-design-text-token="body-sm">Enter your order tracking ID to check your live delivery status.</p>
            <TrackOrderForm />
          </div>

          <p className="font-body text-caption-xs text-on-navy/80 text-center pt-md leading-relaxed" data-design-text-token="caption-xs">
            © 2026, {SITE.name}
          </p>

          <div className="flex justify-center pt-xs">
            <a
              href="https://iamsahed.asf.run/"
              target="_blank"
              rel="noopener noreferrer"
              className="animate-credit-shimmer inline-flex items-center gap-xs px-md py-xs rounded-full border border-on-navy/20 text-on-navy hover:border-sky-blue transition-colors duration-state-change"
            >
              <span className="w-2 h-2 rounded-full bg-sky-blue animate-pulse shrink-0" aria-hidden="true"></span>
              <span className="font-body text-caption-xs text-on-navy/80" data-design-text-token="caption-xs">Design &amp; Maintained by:</span>
              <span className="font-label text-label-sm text-sky-blue" data-design-text-token="label-sm">Abdulla Sahed</span>
            </a>
          </div>
        </div>
      </footer>

      <StickyElements
        price={PRICE_BY_QTY[1]}
        compareAtPrice={699}
        ctaText={variant.ctaText}
        productName={SITE.productName}
        whatsappNumber={config.whatsappNumber}
        whatsappHref={whatsappHref}
      />
    </>
  );
}

