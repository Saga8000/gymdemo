"use client";

import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { Fragment, useRef } from "react";
import { PlateMark } from "@/components/ui/lift";

const ROWS = [["Squat", "Bench", "Deadlift", "Press", "Squat", "Bench"], ["Row", "Carry", "Clean", "Snatch", "Row", "Carry"]];

/** Two rows of lifts that slide past each other as you scroll, and lean into it the faster you go */
export function Band() {
  const ref = useRef<HTMLElement>(null), still = useReducedMotion();
  const { scrollY, scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const lean = useSpring(useTransform(useVelocity(scrollY), [-3000, 0, 3000], [11, 0, -11]), { stiffness: 220, damping: 34 });
  const left = useTransform(p, [0, 1], [2, -46]), right = useTransform(p, [0, 1], [-46, 2]);
  const rows = [useMotionTemplate`translateX(${left}%) skewX(${lean}deg)`, useMotionTemplate`translateX(${right}%) skewX(${lean}deg)`];
  const roll = [useTransform(p, [0, 1], [0, -900]), useTransform(p, [0, 1], [0, 900])];
  return (
    <section ref={ref} aria-hidden className="overflow-hidden py-16 lg:py-28">
      {ROWS.map((words, r) => (
        <motion.div key={r} style={still ? undefined : { transform: rows[r] }} className={`display flex w-max items-center gap-[0.22em] whitespace-nowrap text-[clamp(4.4rem,14vw,14rem)] !leading-[1.06] ${r ? "text-brand [--mark:#0b0b0f] [--plate:rgb(var(--brand))]" : "text-ink [--mark:#0b0b0f] [--plate:#f4f2ee]"}`}>
          {words.map((w, i) => (
            <Fragment key={i}>
              <span>{w}</span>
              <motion.span style={still ? undefined : { rotate: roll[r] }} className="size-[0.62em] shrink-0"><PlateMark className="size-full" /></motion.span>
            </Fragment>
          ))}
        </motion.div>
      ))}
    </section>
  );
}
