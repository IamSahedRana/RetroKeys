export default function Loading() {
  return (
    <main className="min-h-screen bg-surface px-xl py-2xl text-on-surface">
      <div className="flex min-h-[60vh] flex-col items-start justify-center gap-md">
        <p className="font-label text-label-sm uppercase tracking-[0.08em] text-on-surface-secondary">
          RetroKeys
        </p>
        <p className="font-body text-body-md text-on-surface-secondary" role="status" aria-live="polite">
          Loading...
        </p>
      </div>
    </main>
  );
}
