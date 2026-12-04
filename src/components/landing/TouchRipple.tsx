"use client";

import { useEffect, useRef } from "react";

const RINGS = 14;

/** Soft water rings under a finger, anywhere on the page. The barbell section draws its own, so it's skipped. */
export function TouchRipple() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rings = [...(box.current?.children ?? [])] as HTMLElement[];
    let next = 0, last = { x: 0, y: 0, t: 0 };
    const touch = (e: TouchEvent) => {
      const f = e.touches[0], tap = e.type === "touchstart";
      if ((e.target as Element).closest?.("[data-ripples], dialog")) return;
      if (!tap && (e.timeStamp - last.t < 70 || Math.hypot(f.clientX - last.x, f.clientY - last.y) < 14)) return;
      last = { x: f.clientX, y: f.clientY, t: e.timeStamp };
      const at = `translate(${f.clientX - 110}px, ${f.clientY - 110}px)`;
      rings[next].animate([{ transform: `${at} scale(0.08)`, opacity: 0 }, { opacity: tap ? 1 : 0.75, offset: 0.15 }, { transform: `${at} scale(1)`, opacity: 0 }], { duration: 950, easing: "cubic-bezier(0.22, 0.7, 0.4, 1)" });
      next = (next + 1) % RINGS;
    };
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    return () => {
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", touch);
    };
  }, []);
  return (
    <div ref={box} aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: RINGS }, (_, i) => <span key={i} className="touch-ring" />)}
    </div>
  );
}
