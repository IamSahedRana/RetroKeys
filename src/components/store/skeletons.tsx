type SkeletonProps = { className?: string };

function Bone({ className = "" }: SkeletonProps) {
  return <div className={`skeleton-shimmer rounded bg-panel-grey/80 ${className}`} aria-hidden="true" />;
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-md border border-outline-variant bg-surface p-md flex flex-col gap-sm">
      <Bone className="aspect-square w-full rounded-md" />
      <Bone className="h-4 w-3/4" />
      <Bone className="h-4 w-1/2" />
      <Bone className="h-10 w-full rounded-sm mt-xs" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-md" aria-label="Loading products" role="status">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
      <span className="sr-only">Loading products</span>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-lg md:px-2xl py-xl lg:py-2xl" aria-label="Loading product" role="status">
      <div className="grid gap-xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
        <div className="skeleton-shimmer w-full h-[380px] sm:h-[440px] md:h-[520px] lg:h-[620px] rounded-md bg-panel-grey/80" aria-hidden="true" />
        <div className="flex flex-col gap-md max-w-[560px]">
          <Bone className="h-4 w-36" />
          <Bone className="h-10 w-4/5" />
          <Bone className="h-10 w-2/3" />
          <div className="mt-sm flex flex-col gap-sm">
            <Bone className="h-4 w-56" />
            <Bone className="h-4 w-44" />
            <Bone className="h-4 w-52" />
          </div>
          <Bone className="mt-md h-20 w-full rounded-DEFAULT" />
          <Bone className="h-20 w-full rounded-DEFAULT" />
          <Bone className="h-20 w-full rounded-DEFAULT" />
          <Bone className="h-12 w-full rounded-sm" />
          <Bone className="h-4 w-48 mx-auto" />
        </div>
      </div>
      <span className="sr-only">Loading product</span>
    </div>
  );
}
