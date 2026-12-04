"use client";

import { AnimatePresence, motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { cx } from "@/components/ui";
import { LiftButton } from "@/components/ui/lift";
import { COACHES } from "@/config/gym";
import { Photo } from "./Photo";
import { Rise, Title } from "./Scroll";
import { useTrial } from "./trial";

/**
 * On a phone, opening a coach closes the one above, which would pull the new photo off the top of the screen.
 * So the page follows the name while that happens, and brings it to rest just under the menu.
 */
function follow(el: HTMLElement) {
  if (matchMedia("(min-width: 1024px)").matches) return;
  const from = el.getBoundingClientRect().top, rest = 92, t0 = performance.now();
  let stop = false;
  const halt = () => void (stop = true);
  window.addEventListener("touchstart", halt, { once: true, passive: true });
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - t0) / 520)), at = rest + (from - rest) * (1 - k) ** 3;
    if (stop) return;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - at, behavior: "instant" });
    if (k < 1) requestAnimationFrame(step);
    else window.removeEventListener("touchstart", halt);
  };
  requestAnimationFrame(step);
}

export function Coaches() {
  const openTrial = useTrial();
  const [open, setOpen] = useState(COACHES[0].id);
  const current = COACHES.find((c) => c.id === open) ?? COACHES[0];
  // the photo opens from a slit to its full size as you scroll to it
  const still = useReducedMotion(), photo = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: photo, offset: ["start 0.95", "start 0.25"] });
  const v = useTransform(p, [0, 1], [34, 0]), h = useTransform(p, [0, 1], [30, 0]), scale = useTransform(p, [0, 1], [1.35, 1]);
  const clipPath = useMotionTemplate`inset(${v}% ${h}% ${v}% ${h}% round 16px)`;

  return (
    <section id="coaches" className="wrap py-24 lg:py-36">
      <Title text="Ask the person who’s done it" className="max-w-[14ch]" />
      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-14">
        <motion.div ref={photo} style={still ? undefined : { clipPath }} className="relative hidden overflow-hidden rounded-2xl bg-raised lg:col-span-5 lg:block">
          <motion.div style={still ? undefined : { scale }} className="absolute inset-0">
          <AnimatePresence initial={false}>
            <motion.div key={current.id} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
              <Photo src={current.img} alt="" fill sizes="520px" className="object-cover" style={{ objectPosition: current.pos }} />
            </motion.div>
          </AnimatePresence>
          </motion.div>
        </motion.div>

        <ul className="border-t border-white/10 lg:col-span-7">
          {COACHES.map((c, i) => {
            const on = c.id === open;
            return (
              <li key={c.id} className="border-b border-white/10">
                <Rise x={i % 2 ? 110 : -110} y={0}>
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={`coach-${c.id}`} onClick={(e) => {
                      setOpen(on ? "" : c.id);
                      if (!on) follow(e.currentTarget.closest("li")!);
                    }} className="group flex w-full items-center justify-between gap-4 py-5 text-left lg:py-6">
                    <span className="sm:flex sm:items-baseline sm:gap-5">
                      <span className={cx("block font-display text-[1.7rem] font-semibold leading-tight tracking-tight transition-colors lg:text-4xl", !on && "text-ink/65 group-hover:text-ink")}>{c.name}</span>
                      <span className="text-muted">{c.focus}</span>
                    </span>
                    <Plus aria-hidden className={cx("shrink-0 transition-transform duration-300 ease-out", on && "rotate-45")} />
                  </button>
                </h3>
                </Rise>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div id={`coach-${c.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <div className="grid gap-6 pb-7 sm:grid-cols-2">
                        {/* the outer box is what's watched: a clipped element counts as mostly out of view and might never open */}
                        <motion.div initial={still ? false : "shut"} whileInView="open" viewport={{ once: true, margin: "0px 0px -12% 0px" }} className="relative aspect-[4/3] sm:col-span-2 lg:hidden">
                          <motion.div variants={{ shut: { clipPath: "inset(30% 34% 30% 34% round 12px)" }, open: { clipPath: "inset(0% 0% 0% 0% round 12px)" } }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
                          <motion.div variants={{ shut: { scale: 1.4 }, open: { scale: 1 } }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
                            <Photo src={c.img} alt="" fill sizes="100vw" className="object-cover" style={{ objectPosition: c.pos }} />
                          </motion.div>
                          </motion.div>
                        </motion.div>
                        <p className="max-w-[40ch] leading-relaxed text-ink/85">{c.bio} Coaching for {c.years} years.</p>
                        <div>
                          <p className="font-medium">Good to ask about</p>
                          <ul className="mt-2 space-y-1 text-muted">{c.asks.map((a) => <li key={a}>{a}</li>)}</ul>
                        </div>
                        <LiftButton tone="line" size="md" className="justify-self-start" onClick={() => openTrial(`A session with ${c.name}`)}>Train with {c.name.split(" ")[0]}</LiftButton>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
