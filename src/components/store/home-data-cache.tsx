"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";

type HomeSnapshot = {
  savedAt: number;
  data: unknown;
};

const KEY = "rk_home_snapshot_v1";

export function HomeDataCache({ data }: { data: unknown }) {
  const router = useRouter();

  useEffect(() => {
    try {
      const snapshot: HomeSnapshot = { savedAt: Date.now(), data };
      localStorage.setItem(KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage errors
    }
  }, [data]);

  useEffect(() => {
    // Preload checkout so the next tap feels instant.
    router.prefetch(ROUTES.checkout);
  }, [router]);

  return null;
}

export function readHomeSnapshot<T>(): { data: T; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HomeSnapshot;
    if (!parsed || typeof parsed.savedAt !== "number") return null;
    return { data: parsed.data as T, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}
