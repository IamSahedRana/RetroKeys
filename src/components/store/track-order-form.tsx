"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "@/lib/routes";

export function TrackOrderForm() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const id = value.trim().toUpperCase();
        if (!id) return;
        router.push(ROUTES.trackWithId(id));
      }}
      className="flex flex-col gap-md"
    >
      <label className="block">
        <span className="sr-only">Order tracking ID</span>
        <input
          id="tracking-input"
          type="text"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Order tracking ID (e.g. RK-1042)"
          className="w-full h-[48px] px-lg bg-navy border border-on-navy text-on-navy placeholder:text-on-navy/75 rounded-sm font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-sky-blue"
        />
      </label>
      <button
        type="submit"
        className="w-full h-[48px] bg-surface text-navy font-title text-title-sm rounded-sm flex items-center justify-center hover:bg-light-blue transition-colors duration-state-change"
      >
        <span data-design-text-token="title-sm">Track order</span>
      </button>
    </form>
  );
}
