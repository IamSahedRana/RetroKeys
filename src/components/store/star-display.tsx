type Props = {
  rating: number;
  size?: number;
  className?: string;
};

export function StarDisplay({ rating, size = 16, className }: Props) {
  const safe = Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0;
  const full = Math.floor(safe);
  const hasHalf = safe - full >= 0.5;

  return (
    <div
      className={className ?? "flex items-center gap-xs"}
      role="img"
      aria-label={`${safe.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => {
        const isFull = index < full;
        const isHalf = !isFull && index === full && hasHalf;
        const active = isFull || isHalf;

        return (
          <span
            key={index}
            className={`material-symbols-outlined ${active ? "text-star-gold" : "text-outline"}`}
            style={{ fontSize: `${size}px`, fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            {isHalf ? "star_half" : "star"}
          </span>
        );
      })}
    </div>
  );
}
