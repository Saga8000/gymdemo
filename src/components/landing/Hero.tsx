"use client";

import { useReducedMotion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useOrgName } from "@/components/brand";
import { stepDone, useLoaded } from "@/components/loader/Loader";
import { cx } from "@/components/ui";
import { LiftButton, LiftLink } from "@/components/ui/lift";
import { GYM } from "@/config/gym";
import { useDB } from "@/lib/store";
import type { LoadedPlate } from "./Barbell3D";
import { REPS, REST_YAW, clamp, lift, moment } from "./lift";
import { Words } from "./Scroll";
import { BAR_KG, PLATES, fits, oneRepMax, total } from "./plates";
import { useTrial } from "./trial";

const Barbell3D = dynamic(() => import("./Barbell3D"), { ssr: false });

const HEADLINE = "Lift more than you did last month.";
const OPENING = [25, 20, 10];

const CHIP = {
  brand: "bg-brand text-onbrand",
  coal: "bg-[#2c2c35] text-ink",
  bone: "bg-[#e6e2d8] text-bg",
  ring: "border-[3px] border-brand bg-[#1a1a1f] text-ink",
  steel: "bg-[#a5a7ad] text-bg",
};

export function Hero() {
  const openTrial = useTrial();
  const gym = useOrgName();
  const brand = useDB()?.settings.brandColor ?? "#ff5a1f";
  const still = !!useReducedMotion();
  const [plates, setPlates] = useState<LoadedPlate[]>([]);
  const [reps, setReps] = useState(5);
  const [touched, setTouched] = useState(false);
  const next = useRef(0);
  const yaw = useRef(REST_YAW);
  const drag = useRef<{ x: number; yaw: number } | null>(null);

  const add = useCallback((kg: number) => {
    const id = next.current++;
    setPlates((p) => (fits(p.map((x) => x.kg), kg) ? [...p, { id, kg }] : p));
  }, []);

  // The page's one entrance: as the loading screen lifts, weights fall from above and load the bar
  const loaded = useLoaded();
  const started = useRef(false);
  useEffect(() => {
    if (!loaded || started.current) return;
    started.current = true;
    OPENING.forEach((kg, i) => setTimeout(() => add(kg), still ? 0 : 350 + i * 480));
  }, [loaded, add, still]);

  /* Scrolling lifts the bar: the hero stays put while the page scrolls past behind it */
  const track = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null), rack = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null);
  const [rep, setRep] = useState(0);
  useEffect(() => {
    const t = track.current, s = pin.current;
    if (!t || !s || still) return;
    const update = () => {
      const over = Math.max(0, s.offsetHeight - window.innerHeight); // on phones the hero is taller than the screen
      s.style.top = `${-over}px`;
      lift.p = clamp((-t.getBoundingClientRect().top - over) / Math.max(1, t.offsetHeight - s.offsetHeight));
      const m = moment(lift.p), out = Math.min(1, m.front * 1.7);
      setRep(m.rep);
      for (const [el, y] of [[intro.current, -90], [rack.current, 70]] as const) {
        if (!el) continue;
        el.style.opacity = `${1 - out}`;
        el.style.transform = out ? `translateY(${out * y}px)` : "";
        el.inert = out > 0.7;
      }
      if (m.rep && num.current) {
        const last = m.rep > 1 ? REPS[m.rep - 2].kg : BAR_KG;
        num.current.textContent = String(Math.round(last + (REPS[m.rep - 1].kg - last) * Math.min(1, m.pull * 1.15)));
      }
    };
    const ro = new ResizeObserver(update);
    ro.observe(s);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", update);
      lift.p = 0;
    };
  }, [still]);

  // The words hang under the bar and come up off the floor with it
  const onFrame = useCallback(({ bar, floor, up, wide }: { bar: number; floor: number; up: number; wide: boolean }) => {
    const h = hang.current, w = words.current;
    if (!h || !w) return;
    h.style.height = wide ? `${floor + 34}px` : "";
    w.style.transform = wide ? `translateY(${bar + 30}px)` : `translateY(${(1 - up) * 46}px)`;
    w.style.opacity = `${clamp((up - 0.12) * 2.2)}`;
  }, []);

  // Each rep has its own plates. Any the visitor already loaded in the right place stay on.
  const [story, setStory] = useState<LoadedPlate[] | null>(null);
  useEffect(() => {
    if (!rep) return setStory(null);
    let same = true;
    const next = REPS[rep - 1].plates.map((kg, i) => ((same = same && plates[i]?.kg === kg) ? plates[i] : { id: 9000 + i, kg }));
    if (rep > 1 || !plates.length) return setStory(next);
    setStory(next.filter((p) => plates.includes(p))); // clear the sleeves first, then load
    const t = setTimeout(() => setStory(next), 380);
    return () => clearTimeout(t);
  }, [rep, plates]);

  const kgs = plates.map((p) => p.kg);
  const weight = total(kgs);
  const max = oneRepMax(weight, reps);
  const full = !PLATES.some((p) => fits(kgs, p.kg));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: e.clientX, yaw: yaw.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (drag.current) yaw.current = drag.current.yaw + (e.clientX - drag.current.x) * 0.006;
  };
  const up = () => (drag.current = null);

  return (
    <section ref={track} data-ripples aria-label="Introduction" className="relative">
      <div ref={pin} className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[72px] motion-safe:sticky motion-safe:top-0">
        <div
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className="absolute inset-0 cursor-grab touch-pan-y [mask-image:linear-gradient(to_bottom,black_78%,transparent)] active:cursor-grabbing"
        >
          <Barbell3D plates={story ?? plates} gym={gym} brand={brand} still={still} yaw={yaw} strip={strip} onFrame={onFrame} onReady={() => stepDone("scene")} />
        </div>

        <div ref={intro} className="wrap pointer-events-none relative z-10 pt-8 sm:pt-12 lg:pt-[7vh]">
          <h1 className="display max-w-[9.5ch] text-[clamp(2.9rem,12.5vw,4.6rem)] lg:text-[clamp(4rem,6.9vw,7.4rem)]"><Words text={HEADLINE} show={loaded} delay={0.3} /></h1>
          <p className="mt-5 max-w-[38ch] text-lg leading-relaxed text-ink/80 lg:mt-7">
            {gym} is a strength gym in {GYM.area}, with coached classes, calibrated plates and doors that open at 5 am.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 *:pointer-events-auto lg:mt-9">
            <LiftButton onClick={() => openTrial(touched ? `Free trial. I loaded ${weight} kg for ${reps}.` : undefined)}>Book a free trial</LiftButton>
            <LiftLink href="#plans" tone="line">See plans</LiftLink>
          </div>
        </div>

        {/* The gap the bar sits in on phones. On desktop it just pushes the rack to the bottom. */}
        <div ref={strip} aria-hidden className="pointer-events-none min-h-[250px] flex-1 lg:min-h-0" />

        {/* What scrolling lifts */}
        <div ref={hang} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[38svh] overflow-hidden text-center motion-reduce:hidden lg:bottom-auto lg:top-0">
          <div ref={words} className="px-5 opacity-0">
            <p className="text-lg font-medium text-ink/80 lg:text-xl">{REPS[Math.max(0, rep - 1)].when}</p>
            <p className="display text-[clamp(5.5rem,12.5vw,13rem)] tabular-nums !leading-[0.95]"><span ref={num}>20</span><span className="ml-[0.12em] text-[0.36em]">kg</span></p>
            <p className="mx-auto mt-3 max-w-[30ch] text-balance text-lg leading-snug text-ink/80 lg:max-w-none lg:text-xl">{REPS[Math.max(0, rep - 1)].text}</p>
          </div>
        </div>
        <p className={cx("pointer-events-none absolute inset-x-0 bottom-5 z-10 px-5 text-center text-sm text-muted transition-opacity duration-500 motion-reduce:hidden", rep ? "opacity-100" : "opacity-0")} aria-hidden={!rep}>
          An example, not a promise. Your numbers depend on where you start.
        </p>

        <div ref={rack} className="wrap relative z-10 pb-6 lg:pb-8">
          <p aria-hidden className="mb-4 flex items-center justify-center gap-3 text-[15px] font-medium text-ink/80 motion-reduce:hidden lg:justify-end"><span className="scroll-cue" />Scroll to lift the bar</p>
          <div className="glass grid gap-x-8 gap-y-5 rounded-2xl p-5 lg:grid-cols-[auto_1fr_auto] lg:items-center lg:px-7">
          <div className="flex items-end justify-between gap-6 lg:block">
            <p className="text-sm text-muted">On the bar</p>
            <p className="text-4xl font-semibold tracking-tight lg:mt-0.5 lg:min-w-[4.6ch]" aria-live="polite">
              {weight}<span className="ml-1.5 text-lg font-medium text-muted">kg</span>
            </p>
          </div>

          <div className="lg:border-l lg:border-white/10 lg:pl-8">
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <p className="text-sm text-muted" id="rack-hint">{full ? "The bar is full. Strip it to start again." : `Add a pair of plates to the ${BAR_KG} kg bar`}</p>
              <button
                type="button" onClick={() => { setTouched(true); setPlates([]); }} disabled={!plates.length}
                className="-my-2 shrink-0 rounded px-1 py-2 text-sm font-medium underline decoration-white/30 underline-offset-4 hover:decoration-white disabled:opacity-30"
              >
                Strip the bar
              </button>
            </div>
            <div role="group" aria-labelledby="rack-hint" className="mt-2.5 flex gap-2 sm:gap-3">
              {PLATES.map((p) => (
                <button
                  key={p.kg} type="button" aria-label={`Add two ${p.kg} kg plates`} disabled={!fits(kgs, p.kg)}
                  onClick={() => { setTouched(true); add(p.kg); }}
                  className={cx(
                    "plate-chip grid aspect-square w-full max-w-[52px] place-items-center rounded-full text-[15px] font-bold tabular-nums",
                    "disabled:opacity-25", CHIP[p.tone],
                  )}
                >
                  {p.kg}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-6 border-t border-white/10 pt-4 lg:gap-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div>
              <p className="text-sm text-muted">Reps you can do</p>
              <div className="mt-1 flex items-center gap-1">
                <button type="button" aria-label="One rep fewer" disabled={reps === 1} onClick={() => { setTouched(true); setReps(reps - 1); }} className="grid size-10 place-items-center rounded-full bg-white/[0.08] transition-[background-color,color,transform] hover:bg-ink hover:text-bg active:scale-90 disabled:pointer-events-none disabled:opacity-30"><Minus size={16} aria-hidden /></button>
                <span className="w-9 text-center text-xl font-semibold tabular-nums">{reps}</span>
                <button type="button" aria-label="One rep more" disabled={reps === 12} onClick={() => { setTouched(true); setReps(reps + 1); }} className="grid size-10 place-items-center rounded-full bg-white/[0.08] transition-[background-color,color,transform] hover:bg-ink hover:text-bg active:scale-90 disabled:pointer-events-none disabled:opacity-30"><Plus size={16} aria-hidden /></button>
              </div>
            </div>
            <div className="text-right lg:min-w-[9.5rem] lg:text-left">
              <p className="text-sm text-muted">Estimated one-rep max</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight" aria-live="polite">{max}<span className="ml-1.5 text-lg font-medium text-muted">kg</span></p>
            </div>
          </div>
          </div>
        </div>
      </div>
      {/* how much scrolling the lift takes */}
      <div aria-hidden className="hidden h-[270svh] motion-safe:block" />
      <ul className="sr-only">{REPS.map((r) => <li key={r.when}>{r.when}, for example {r.kg} kg. {r.text}</li>)}</ul>
    </section>
  );
}
