export default function Loading() {
  return (
    <main className="min-h-screen bg-surface" aria-busy="true" aria-label="Loading page">
      <div className="mx-auto w-full max-w-[1280px] px-lg md:px-2xl">
        <header className="flex h-[64px] items-center justify-between border-b border-outline-variant">
          <div className="font-brand text-brand-wordmark text-navy">RetroKeys</div>
          <div className="h-9 w-28 rounded-full bg-panel-grey/80" />
        </header>

        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-panel-grey/70">
          <div className="h-full w-1/3 rounded-full bg-navy/70 animate-pulse" />
        </div>

        <div className="py-xl lg:py-2xl animate-pulse">
          <div className="grid gap-xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
            <div className="aspect-[4/5] w-full rounded-md bg-panel-grey/80" />

            <div className="flex flex-col gap-md max-w-[560px]">
              <div className="h-4 w-36 rounded bg-panel-grey/80" />
              <div className="h-10 w-4/5 rounded bg-panel-grey/80" />
              <div className="h-10 w-2/3 rounded bg-panel-grey/80" />
              <div className="mt-sm flex flex-col gap-sm">
                <div className="h-4 w-56 rounded bg-panel-grey/80" />
                <div className="h-4 w-44 rounded bg-panel-grey/80" />
                <div className="h-4 w-52 rounded bg-panel-grey/80" />
              </div>
              <div className="mt-md h-20 w-full rounded-DEFAULT bg-panel-grey/80" />
              <div className="h-20 w-full rounded-DEFAULT bg-panel-grey/80" />
              <div className="h-12 w-full rounded-sm bg-navy/10" />
            </div>
          </div>
        </div>

        <p className="sr-only" role="status" aria-live="polite">Loading</p>
      </div>
    </main>
  );
}
