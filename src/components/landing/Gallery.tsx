"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const LiquidPhotos = dynamic(() => import("./LiquidPhotos"), { ssr: false });

type Shot = { src: string; alt: string; ratio: string };
const COLS: { drift: [string, string]; shots: Shot[] }[] = [
  { drift: ["0%", "-14%"], shots: [{ src: "/img/g1.jpg", alt: "Member getting set under a barbell", ratio: "4/5" }, { src: "/img/g2.jpg", alt: "Benches and treadmills by the windows", ratio: "4/3" }] },
  { drift: ["-14%", "4%"], shots: [{ src: "/img/g3.jpg", alt: "Empty training floor at night", ratio: "4/3" }, { src: "/img/g4.jpg", alt: "Machines and free weights on the main floor", ratio: "4/5" }] },
  { drift: ["4%", "-18%"], shots: [{ src: "/img/g5.jpg", alt: "Member curling heavy dumbbells", ratio: "4/5" }, { src: "/img/g6.jpg", alt: "Member doing sit-ups on a mat", ratio: "4/3" }] },
];

function Column({ col, progress, className }: { col: (typeof COLS)[number]; progress: MotionValue<number>; className?: string }) {
  const still = useReducedMotion();
  const y = useTransform(progress, [0, 1], still ? ["0%", "0%"] : col.drift);
  return (
    <motion.div style={{ y }} className={className}>
      {col.shots.map((s) => (
        <div key={s.src} className="relative mb-3 overflow-hidden rounded-xl bg-raised sm:mb-5" style={{ aspectRatio: s.ratio }}>
          <Image src={s.src} alt={s.alt} fill sizes="(min-width:640px) 33vw, 50vw" className="object-cover" />
        </div>
      ))}
    </motion.div>
  );
}

export function Gallery() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  // the liquid layer loads just before the photos come into view, and only where there's a mouse
  useEffect(() => {
    if (!ref.current || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <section aria-label="Photos of the gym" ref={ref} className="relative h-[78vw] max-h-[860px] min-h-[420px] overflow-hidden border-y border-white/10">
      <div className="grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 sm:gap-5 sm:px-5">
        {COLS.map((c, i) => <Column key={i} col={c} progress={scrollYProgress} className={i === 2 ? "hidden sm:block" : undefined} />)}
      </div>
      {near && <LiquidPhotos section={ref} />}
    </section>
  );
}
