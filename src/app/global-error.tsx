"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ROUTES } from "@/lib/routes";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="min-h-screen bg-white px-5 py-10 text-[#111827]">
          <div className="mx-auto flex min-h-[60vh] w-full max-w-[430px] flex-col items-start justify-center gap-4 md:max-w-3xl lg:max-w-5xl">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#4B5563]">
              RetroKeys
            </p>
            <h1 className="text-[28px] font-bold leading-[34px]">Something went wrong</h1>
            <p className="text-[15px] leading-6 text-[#4B5563]">
              We could not load this page right now. Please try again.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-12 items-center justify-center rounded-lg bg-[#1F2937] px-6 text-[15px] font-bold text-white"
              >
                Try again
              </button>
              <Link
                href={ROUTES.home}
                className="inline-flex h-12 items-center justify-center rounded-lg border border-[#D1D5DB] px-6 text-[15px] font-bold text-[#111827]"
              >
                Go to home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
