"use client";

import { motion, useInView, useMotionTemplate, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui";

// Scroll effects shared by the sections. With reduced motion switched on, everything is simply in place.

const OUT = [0.22, 1, 0.36, 1] as const;

/** Each word rises from behind its own line */
export function Words({ text, show, delay = 0 }: { text: string; show: boolean; delay?: number }) {
  const still = useReducedMotion();
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((w, i) => (
          <span key={i} className="mr-[0.22em] inline-block overflow-hidden pb-[0.14em] align-top last:mr-0 [margin-bottom:-0.14em]">
            <motion.span className="inline-block" initial={still ? false : { y: "115%" }} animate={show || still ? { y: 0 } : { y: "115%" }} transition={{ duration: 0.85, delay: delay + 0.06 * i, ease: OUT }}>
              {w}
            </motion.span>
          </span>
        ))}
      </span>
    </>
  );
}

export function Title({ text, id, className }: { text: string; id?: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -16% 0px" });
  return <h2 ref={ref} id={id} className={cx("display text-[clamp(2.6rem,5.6vw,5rem)]", className)}><Words text={text} show={seen} /></h2>;
}

/** A section that arrives as a narrow card and widens to fill the screen */
export function Widen({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion(), wide = useWide(); // only a little on a phone, or the card would cut off its own text
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start 0.2"] });
  const side = useTransform(p, [0, 1], [wide ? 11 : 4, 0]), round = useTransform(p, [0, 1], [56, 0]);
  const clipPath = useMotionTemplate`inset(0 ${side}% 0 ${side}% round ${round}px ${round}px 0 0)`;
  return <motion.section ref={ref} id={id} style={still ? undefined : { clipPath }} className="bg-raised">{children}</motion.section>;
}

/** True on screens wide enough for the desktop layout */
export function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const q = matchMedia("(min-width: 1024px)");
    const on = () => setWide(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return wide;
}

type Start = { x?: number; y?: number; rotate?: number; rotateX?: number; scale?: number };
const PLACED = { x: 0, y: 0, rotate: 0, rotateX: 0, scale: 1, opacity: 1 };

/**
 * Phones only: the element swings into place as it's scrolled up from the bottom of the screen.
 * Each one follows its own position, since on a phone things arrive one at a time.
 */
export function useRise<T extends HTMLElement>({ x = 0, y = 70, rotate = 0, rotateX = 0, scale = 1 }: Start = {}) {
  const ref = useRef<T>(null);
  const still = useReducedMotion(), wide = useWide();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 1.02", "start 0.64"] });
  const style = {
    x: useTransform(p, [0, 1], [x, 0]), y: useTransform(p, [0, 1], [y, 0]), rotate: useTransform(p, [0, 1], [rotate, 0]),
    rotateX: useTransform(p, [0, 1], [rotateX, 0]), scale: useTransform(p, [0, 1], [scale, 1]), opacity: useTransform(p, [0, 0.4], [0, 1]),
    transformPerspective: 900, transformOrigin: "50% 100%",
  };
  return { ref, style: still || wide ? PLACED : style, wide };
}

export function Rise({ className, children, ...start }: Start & { className?: string; children: ReactNode }) {
  const { ref, style } = useRise<HTMLDivElement>(start);
  return <motion.div ref={ref} style={style} className={className}>{children}</motion.div>;
}

/** Cards start as one stack in the middle and are dealt out to their places. On a phone each one tips up in turn. */
export function Deal({ p, i, of, className, children }: { p: MotionValue<number>; i: number; of: number; className?: string; children: ReactNode }) {
  const still = useReducedMotion();
  const { ref, style, wide } = useRise<HTMLElement>({ y: 110, rotateX: 42, rotate: i % 2 ? 5 : -5, scale: 0.86 });
  const from = (of - 1) / 2 - i;
  const x = useTransform(p, [0, 1], [`${from * 102}%`, "0%"]);
  const rotate = useTransform(p, [0, 1], [from * -7, 0]);
  const y = useTransform(p, [0, 1], [90 + Math.abs(from) * 30, 0]);
  return <motion.article ref={ref} style={still || !wide ? style : { ...PLACED, x, y, rotate, zIndex: from ? 0 : 1 }} className={cx("relative", className)}>{children}</motion.article>;
}
