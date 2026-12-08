import Link from "next/link";
import { ROUTES } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-surface px-xl py-2xl text-on-surface">
      <div className="flex min-h-[60vh] flex-col items-start justify-center gap-lg">
        <p className="font-label text-label-sm uppercase tracking-[0.08em] text-on-surface-secondary">
          RetroKeys
        </p>
        <h1 className="font-headline text-headline-lg text-on-surface">Page not found</h1>
        <p className="font-body text-body-md text-on-surface-secondary">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          href={ROUTES.home}
          className="inline-flex h-[48px] items-center justify-center rounded-DEFAULT bg-navy px-2xl font-title text-title-sm text-on-navy transition-colors duration-state-change ease-state-change hover:bg-navy-hover"
        >
          Go to home
        </Link>
      </div>
    </main>
  );
}
