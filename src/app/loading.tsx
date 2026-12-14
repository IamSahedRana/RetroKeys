import { ProductDetailSkeleton } from "@/components/store/skeletons";

export default function Loading() {
  return (
    <main className="min-h-screen bg-surface" aria-busy="true" aria-label="Loading page">
      <div className="mx-auto w-full max-w-[1280px] px-lg md:px-2xl">
        <header className="flex h-[64px] items-center justify-between border-b border-outline-variant">
          <div className="font-brand text-brand-wordmark text-navy">RetroKeys</div>
          <div className="h-9 w-28 rounded-full skeleton-shimmer" aria-hidden="true" />
        </header>
      </div>
      <ProductDetailSkeleton />
    </main>
  );
}
