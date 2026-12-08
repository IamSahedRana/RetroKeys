"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ROUTES } from "@/lib/routes";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Avoid logging sensitive details to the client console in production.
    void error;
  }, [error]);

  return (
    <main className="min-h-screen bg-surface px-xl py-2xl text-on-surface">
      <div className="flex min-h-[60vh] flex-col items-start justify-center gap-lg">
        <p className="font-label text-label-sm uppercase tracking-[0.08em] text-on-surface-secondary">
          RetroKeys
        </p>
        <h1 className="font-headline text-headline-lg text-on-surface">Something went wrong</h1>
        <p className="font-body text-body-md text-on-surface-secondary">
          We could not load this page right now. Please try again.
        </p>
        <div className="flex flex-wrap gap-sm">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-[48px] items-center justify-center rounded-DEFAULT bg-navy px-2xl font-title text-title-sm text-on-navy transition-colors duration-state-change ease-state-change hover:bg-navy-hover"
          >
            Try again
          </button>
          <Link
            href={ROUTES.home}
            className="inline-flex h-[48px] items-center justify-center rounded-DEFAULT border border-outline px-2xl font-title text-title-sm text-on-surface transition-colors duration-state-change ease-state-change hover:bg-panel-grey"
          >
            Go to home
          </Link>
        </div>
      </div>
    </main>
  );
}
