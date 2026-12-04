"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { Rise } from "./Scroll";
import { GYM, TIMETABLE, ZONES } from "@/config/gym";

// Counted from the gym's own data, so the numbers stay true when the data changes
const kit = (zone: string, name: string) => ZONES.find((z) => z.id === zone)!.kit.find(([n]) => n === name)![1];
const STATS: [number, string][] = [
  [kit("platforms", "Lifting platforms") + kit("racks", "Power racks"), "racks and platforms to lift on"],
  [TIMETABLE.flat().length, "coached classes every week"],
  [GYM.hours.reduce((s, h) => s + h.close - h.open, 0), "hours open, Monday to Sunday"],
  [ZONES.reduce((s, z) => s + z.size, 0), "square metres of training floor"],
];

function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const still = useReducedMotion();
  useEffect(() => {
    if (!seen || still || !ref.current) return;
    const el = ref.current;
    const a = animate(0, to, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = String(Math.round(v))) });
    return () => {
      a.stop();
      el.textContent = String(to);
    };
  }, [seen, still, to]);
  return <span ref={ref}>{to}</span>;
}

export const Stats = () => (
  <section aria-label="The gym in numbers" className="border-y border-white/10">
    <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-14 lg:grid-cols-4 lg:py-20">
      {STATS.map(([n, label], i) => (
        <Rise key={label} x={i % 2 ? 70 : -70} y={40} scale={0.7} className="flex flex-col-reverse justify-end">
          <dt className="mt-3 max-w-[20ch] text-balance leading-snug text-muted">{label}</dt>
          <dd className="display text-[clamp(3.2rem,7vw,6rem)]"><Count to={n} /></dd>
        </Rise>
      ))}
    </dl>
  </section>
);
