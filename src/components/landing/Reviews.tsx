"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useRef, useState } from "react";
import { IconButton } from "@/components/ui";
import { REVIEWS } from "@/config/gym";

export function Reviews() {
  const [i, setI] = useState(0);
  const r = REVIEWS[i];
  const go = (d: number) => setI((i + d + REVIEWS.length) % REVIEWS.length);
  const fig = useRef<HTMLElement>(null), still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: fig, offset: ["start 0.85", "start 0.3"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => !still && fig.current?.style.setProperty("--lit", v.toFixed(3)));
  const words = `“${r.quote}”`.split(" ");
  return (
    <section aria-label="What members say" className="wrap py-24 lg:py-40">
      <figure ref={fig} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} className="min-h-[15rem] lg:min-h-[17rem]">
            <blockquote className="max-w-[26ch] font-display text-[clamp(1.9rem,4.3vw,3.9rem)] font-semibold leading-[1.08] tracking-[-0.025em] [word-spacing:0.08em]">
              {words.map((w, n) => <span key={n} style={{ opacity: `clamp(0.16, calc(var(--lit, 1) * ${words.length + 4} - ${n}), 1)` }}>{w} </span>)}
            </blockquote>
            <figcaption className="mt-7 text-lg"><span className="font-semibold">{r.name}</span> <span className="ml-2 text-muted">{r.since}</span></figcaption>
          </motion.div>
        </AnimatePresence>
      </figure>
      <div className="mt-8 flex items-center gap-2">
        <IconButton label="Previous review" icon={ArrowLeft} onClick={() => go(-1)} className="border border-white/15" />
        <IconButton label="Next review" icon={ArrowRight} onClick={() => go(1)} className="border border-white/15" />
        <p className="ml-3 text-sm text-muted">{i + 1} of {REVIEWS.length}</p>
      </div>
    </section>
  );
}
