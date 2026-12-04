"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type HTMLMotionProps, type MotionValue } from "framer-motion";
import { useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cx } from "@/components/ui";
import { ZONES } from "@/config/gym";
import { Title } from "./Scroll";

// Where each room starts before the plan slides together: across, down (px), turn (degrees)
const APART = [[-90, -70, -9], [80, -110, 8], [-120, 60, 7], [110, 50, -8], [-50, 130, -6], [90, 140, 10]];

function Room({ p, n, ...rest }: { p: MotionValue<number>; n: number; ref?: Ref<HTMLButtonElement> } & HTMLMotionProps<"button">) {
  const still = useReducedMotion();
  const [ax, ay, turn] = APART[n % APART.length];
  const x = useTransform(p, [0, 1], [ax, 0]), y = useTransform(p, [0, 1], [ay, 0]), rotate = useTransform(p, [0, 1], [turn, 0]);
  const opacity = useTransform(p, [0, 0.5], [0, 1]);
  return <motion.button {...rest} style={still ? rest.style : { ...rest.style, x, y, rotate, opacity }} />;
}

export function FloorPlan() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const zone = ZONES[i];
  const plan = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: plan, offset: ["start 1", "start 0.32"] });
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (i + step + ZONES.length) % ZONES.length;
    setI(n);
    tabs.current[n]?.focus();
  };

  return (
    <section id="floor" className="overflow-x-clip"><div className="wrap py-24 lg:py-36">
      <div className="mb-10 grid gap-5 lg:mb-14 lg:grid-cols-12 lg:items-end">
        <Title text="Walk the floor before you visit" className="lg:col-span-7" />
        <p className="max-w-[46ch] text-lg leading-relaxed text-muted lg:col-span-5">Pick an area of the plan to see what&rsquo;s there and how much of it there is.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <div ref={plan} role="tablist" aria-label="Gym floor plan" onKeyDown={keys} className="relative grid aspect-[6/5] grid-cols-6 grid-rows-5 gap-1.5 rounded-2xl border border-white/15 p-1.5 sm:gap-2 sm:p-2">
          {ZONES.map((z, n) => (
            <Room
              p={scrollYProgress} n={n} key={z.id} ref={(el) => void (tabs.current[n] = el)} role="tab" id={`tab-${z.id}`} aria-selected={n === i} aria-controls="zone" tabIndex={n === i ? 0 : -1}
              onClick={() => setI(n)} onPointerEnter={(e) => e.pointerType === "mouse" && setI(n)} style={{ gridArea: z.area }}
              className={cx(
                "flex flex-col justify-between rounded-[10px] p-3 text-left transition-colors duration-300 sm:p-5",
                n === i ? "bg-brand text-onbrand" : "bg-white/[0.06] text-ink hover:bg-white/10",
              )}
            >
              <span className="font-display text-lg font-semibold leading-none tracking-tight sm:text-3xl">{z.name}</span>
              <span className={cx("text-sm", n === i ? "text-onbrand/80" : "text-muted")}>{z.size} m²</span>
            </Room>
          ))}
          <span aria-hidden className="absolute -bottom-px left-[8%] h-[3px] w-[16%] translate-y-1/2 bg-bg" />
          <span className="absolute left-[8%] top-full w-[16%] pt-2 text-center text-sm text-muted">Entrance</span>
        </div>

        <div id="zone" role="tabpanel" aria-labelledby={`tab-${zone.id}`} className="relative mt-8 min-h-[440px] overflow-hidden rounded-2xl bg-raised lg:mt-0">
          <AnimatePresence initial={false}>
            <motion.div key={zone.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0">
              <Image src={zone.img} alt={zone.alt} fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/10" />
            </motion.div>
          </AnimatePresence>
          <div className="relative flex h-full min-h-[440px] flex-col justify-end p-6 sm:p-8">
            <p className="max-w-[40ch] text-xl font-medium leading-snug sm:text-2xl">{zone.text}</p>
            <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-white/20 pt-5">
              {zone.kit.map(([name, n]) => (
                <div key={name} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 text-sm leading-snug text-ink/75">{name}</dt>
                  <dd className="text-3xl font-semibold tracking-tight">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div></section>
  );
}
