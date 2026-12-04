"use client";

import { useEffect } from "react";
import { useDB } from "@/lib/store";

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Applies the organisation's colour to the whole app, with readable text on top of it */
export function BrandTheme() {
  const color = useDB()?.settings.brandColor;
  useEffect(() => {
    if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return;
    const c = rgb(color);
    const s = document.documentElement.style;
    s.setProperty("--brand", c.join(" "));
    s.setProperty("--on-brand", lum(c) > 0.18 ? "11 11 15" : "255 255 255");
  }, [color]);
  return null;
}

export const useOrgName = () => useDB()?.settings.name ?? "PowerGym";

/** A plate seen end-on */
export const PlateMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <circle cx="16" cy="16" r="15" fill="rgb(var(--brand))" />
    <circle cx="16" cy="16" r="10.5" fill="none" stroke="#0b0b0f" strokeOpacity=".45" strokeWidth="1.5" />
    <circle cx="16" cy="16" r="5.5" fill="#0b0b0f" />
    <circle cx="16" cy="16" r="2.4" fill="#f4f2ee" />
  </svg>
);

export const Wordmark = () => (
  <span className="flex items-center gap-2.5">
    <PlateMark className="size-7" />
    <span className="font-display text-xl font-semibold tracking-[-0.02em]">{useOrgName()}</span>
  </span>
);
