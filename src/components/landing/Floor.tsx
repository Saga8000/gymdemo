"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type HTMLMotionProps, type MotionValue } from "framer-motion";
import { useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cx } from "@/components/ui";
import { PlateMark } from "@/components/ui/lift";
import { ZONES } from "@/config/gym";
import { clamp } from "./lift";
import { glide } from "./motion";
import { Photo } from "./Photo";
import { Title, useRise, useWide } from "./Scroll";

// The way a visitor would walk round, starting from the door
const WALK = ["turf", "platforms", "racks", "dumbbells", "studio"].map((id) => ZONES.findIndex((z) => z.id === id)).filter((i) => i >= 0);
const DOOR = { x: 16, y: 100 };
const centre = (area: string) => {
  const [r1, c1, r2, c2] = area.split("/").map(Number);
  return { x: ((c1 + c2) / 2 - 1) / 0.06, y: ((r1 + r2) / 2 - 1) / 0.05 };
};
// Where the walking plate is at each point of the scroll: it waits in each room, then rolls to the next
const STOPS = [0, ...WALK.flatMap((_, k) => [(k + 0.22) / WALK.length, (k + 0.82) / WALK.length])];
const PATH = [DOOR, ...WALK.flatMap((z) => [centre(ZONES[z].area), centre(ZONES[z].area)])];

// Where each room starts before the plan slides together: across, down (px), turn (degrees)
const APART = [[-90, -70, -9], [80, -110, 8], [-120, 60, 7], [110, 50, -8], [-50, 130, -6], [90, 140, 10]];

function Room({ p, n, ...rest }: { p: MotionValue<number>; n: number; ref?: Ref<HTMLButtonElement> } & HTMLMotionProps<"button">) {
  const still = useReducedMotion();
  const [ax, ay, turn] = APART[n % APART.length], at = [0.35, 0.97];
  const x = useTransform(p, at, [ax, 0]), y = useTransform(p, at, [ay, 0]), rotate = useTransform(p, at, [turn, 0]);
  const opacity = useTransform(p, [0.3, 0.6], [0, 1]);
  return <motion.button {...rest} style={still ? rest.style : { ...rest.style, x, y, rotate, opacity }} />;
}

export function FloorPlan() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const zone = ZONES[i];
  const panel = useRise<HTMLDivElement>({ y: 120, rotateX: 34, scale: 0.86 });

  // On desktop the section stays put and scrolling walks you through the rooms
  const track = useRef<HTMLElement>(null);
  const wide = useWide(), still = useReducedMotion(), walking = wide && !still;
  const { scrollYProgress: arrive } = useScroll({ target: track, offset: ["start end", "start start"] });
  const { scrollYProgress: walk } = useScroll({ target: track, offset: ["start start", "end end"] });
  useMotionValueEvent(walk, "change", (v) => {
    if (walking) setI(WALK[Math.min(WALK.length - 1, Math.floor(clamp(v) * WALK.length))]);
  });
  const left = useTransform(walk, STOPS, PATH.map((c) => `${c.x}%`)), top = useTransform(walk, STOPS, PATH.map((c) => `${c.y}%`));
  const roll = useTransform(walk, [0, 1], [0, 1260]);

  const go = (n: number) => {
    const t = track.current;
    if (!walking || !t) return setI(n);
    glide.to(t.getBoundingClientRect().top + window.scrollY + ((WALK.indexOf(n) + 0.5) / WALK.length) * (t.offsetHeight - window.innerHeight));
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (i + step + ZONES.length) % ZONES.length;
    go(n);
    tabs.current[n]?.focus({ preventScroll: true });
  };

  return (
    <section ref={track} id="floor" className="relative lg:motion-safe:h-[420svh]">
      <div className="overflow-x-clip lg:motion-safe:sticky lg:motion-safe:top-0 lg:motion-safe:h-[100svh]">
        <div className="wrap flex h-full flex-col justify-center py-24 lg:pb-12 lg:pt-28">
          <div className="mb-10 grid gap-5 lg:mb-[4svh] lg:grid-cols-12 lg:items-end">
            <Title text="Walk the floor before you visit" className="lg:col-span-7 lg:!text-[clamp(2.6rem,min(5vw,8.4svh),5rem)]" />
            <p className="max-w-[46ch] text-lg leading-relaxed text-muted lg:col-span-5">{walking ? "Keep scrolling to walk through it, or click a room to go straight there." : "Pick an area of the plan to see what’s there and how much of it there is."}</p>
          </div>

          <div className="grid gap-4 lg:max-h-[560px] lg:min-h-0 lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)] lg:gap-6">
            <div role="tablist" aria-label="Gym floor plan" onKeyDown={keys} className="relative grid aspect-[6/5] grid-cols-6 grid-rows-5 gap-1.5 rounded-2xl border border-white/15 p-1.5 sm:gap-2 sm:p-2 lg:aspect-auto">
              {ZONES.map((z, n) => (
                <Room
                  p={arrive} n={n} key={z.id} ref={(el) => void (tabs.current[n] = el)} role="tab" id={`tab-${z.id}`} aria-selected={n === i} aria-controls="zone" tabIndex={n === i ? 0 : -1}
                  onClick={() => go(n)} style={{ gridArea: z.area }}
                  className={cx(
                    "gloss flex flex-col justify-between rounded-[10px] p-3 text-left transition-colors duration-300 sm:p-5",
                    n === i ? "bg-brand text-onbrand" : "bg-white/[0.06] text-ink hover:bg-white/10",
                  )}
                >
                  <span className="font-display text-lg font-semibold leading-none tracking-tight sm:text-3xl">{z.name}</span>
                  <span className={cx("text-sm", n === i ? "text-onbrand/80" : "text-muted")}>{z.size} m²</span>
                </Room>
              ))}
              {walking && (
                <motion.div aria-hidden style={{ left, top }} className="pointer-events-none absolute z-10 -ml-7 -mt-7 size-14 [--mark:#0b0b0f] [--plate:#f4f2ee]">
                  <motion.div style={{ rotate: roll }} className="size-full rounded-full shadow-[0_8px_24px_rgb(0_0_0/0.5)]"><PlateMark className="size-full" /></motion.div>
                </motion.div>
              )}
              <span aria-hidden className="absolute -bottom-px left-[8%] h-[3px] w-[16%] translate-y-1/2 bg-bg" />
              <span className="absolute left-[8%] top-full w-[16%] pt-2 text-center text-sm text-muted">Entrance</span>
            </div>

            <motion.div ref={panel.ref} style={panel.style} id="zone" role="tabpanel" aria-labelledby={`tab-${zone.id}`} className="relative mt-8 min-h-[440px] overflow-hidden rounded-2xl bg-raised lg:mt-0 lg:min-h-0">
              <AnimatePresence initial={false}>
                {/* each room's photo is pulled up over the last one */}
                <motion.div
                  key={zone.id} initial={still ? { opacity: 0 } : { clipPath: "inset(100% 0% 0% 0%)" }} animate={still ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
                  exit={{ opacity: still ? 0 : 0.99 }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0"
                >
                  <motion.div initial={still ? false : { scale: 1.3 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
                    <Photo src={zone.img} alt={zone.alt} fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover" />
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/10" />
                </motion.div>
              </AnimatePresence>
              <motion.div key={zone.id + "t"} initial={still ? false : { y: 46, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }} className="relative flex h-full min-h-[440px] flex-col justify-end p-6 sm:p-8 lg:min-h-0">
                <p className="max-w-[40ch] text-xl font-medium leading-snug sm:text-2xl">{zone.text}</p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-white/20 pt-5">
                  {zone.kit.map(([name, n]) => (
                    <div key={name} className="flex flex-col-reverse justify-end">
                      <dt className="mt-1 text-sm leading-snug text-ink/75">{name}</dt>
                      <dd className="text-3xl font-semibold tracking-tight">{n}</dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
