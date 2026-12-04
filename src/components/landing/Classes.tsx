"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Chips, cx } from "@/components/ui";
import { GYM, TIMETABLE, clock, type ClassKind } from "@/config/gym";
import { Title, useRise, Widen } from "./Scroll";
import { useTrial } from "./trial";

const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** The gym's local time, wherever the visitor is */
export function useGymTime() {
  const [t, setT] = useState<{ day: number; mins: number } | null>(null);
  useEffect(() => {
    const tick = () => {
      const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
      setT({ day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() });
    };
    tick();
    const i = setInterval(tick, 30_000);
    return () => clearInterval(i);
  }, []);
  return t;
}

function Row({ p, i: n, className, children }: { p: MotionValue<number>; i: number; className: string; children: ReactNode }) {
  const still = useReducedMotion(), i = Math.min(n, 5);
  const { ref, style, wide } = useRise<HTMLLIElement>({ y: 46, rotateX: -60, scale: 0.92 });
  const x = useTransform(p, [i * 0.09, 0.5 + i * 0.09], [160 + i * 40, 0]), opacity = useTransform(p, [i * 0.09, 0.35 + i * 0.09], [0, 1]);
  return <li ref={ref} className={className}><motion.div style={still || !wide ? style : { x, opacity }} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 md:grid-cols-[9rem_1.4fr_1fr_9rem_auto]">{children}</motion.div></li>;
}

export function Classes() {
  const list = useRef<HTMLUListElement>(null);
  const { scrollYProgress: p } = useScroll({ target: list, offset: ["start 0.98", "start 0.36"] });
  const openTrial = useTrial();
  const now = useGymTime();
  const [picked, setPicked] = useState<number | null>(null);
  const [kind, setKind] = useState<"All" | ClassKind>("All");
  const day = picked ?? now?.day ?? 1;
  const rows = TIMETABLE[day].filter((c) => kind === "All" || c.kind === kind);

  return (
    <Widen id="classes">
      <div className="wrap py-24 lg:py-32">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <Title text="Turn up, get coached" className="max-w-[12ch]" />
          <Chips label="Type of class" value={kind} onChange={setKind} options={(["All", "Strength", "Conditioning", "Mobility"] as const).map((k) => ({ value: k, label: k }))} />
        </div>

        <div role="group" aria-label="Day" className="mt-10 grid grid-cols-7 gap-1 sm:gap-2">
          {ORDER.map((d) => {
            const name = GYM.hours[d].day;
            return (
              <button
                key={d} type="button" aria-pressed={d === day} aria-label={name} onClick={() => setPicked(d)}
                className={cx("relative isolate flex h-14 flex-col items-center justify-center rounded-full text-[15px] font-medium transition-colors active:scale-95 sm:h-16", d === day ? "text-bg" : "bg-white/[0.05] text-muted hover:bg-white/10 hover:text-ink")}
              >
                {d === day && <motion.span layoutId="day" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="sm:hidden">{name.slice(0, 2)}</span>
                <span className="hidden sm:inline">{name.slice(0, 3)}</span>
                {now?.day === d && <span className={cx("text-xs font-normal", d === day ? "text-bg/70" : "text-muted")}>Today</span>}
              </button>
            );
          })}
        </div>

        <ul ref={list} className="mt-4 min-h-[420px] divide-y divide-white/10">
          {rows.map((c, i) => {
            const start = c.h * 60 + c.m;
            const today = now?.day === day;
            const over = today && now.mins >= start + c.mins;
            const live = today && now.mins >= start && !over;
            return (
              <Row p={p} i={i} key={c.name + start} className={cx("py-5", over && "opacity-50")}>
                <p className="order-2 text-[15px] tabular-nums text-muted md:order-none md:text-lg md:text-ink">{clock(c.h, c.m)}<span className="md:hidden">, {c.mins} min with {c.coach.split(" ")[0]}</span></p>
                <h3 className="order-1 text-xl font-semibold tracking-tight md:order-none md:text-2xl">{c.name}</h3>
                <p className="hidden text-muted md:block">{c.coach}</p>
                <p className="hidden text-muted md:block">{live ? <span className="font-medium text-ink">On now</span> : over ? "Finished" : `${c.mins} min, ${c.spots} people`}</p>
                <Button
                  variant="quiet" className="order-1 row-span-2 md:order-none md:row-span-1" disabled={over || live} aria-label={`Try ${c.name}, ${GYM.hours[day].day} ${clock(c.h, c.m)}`}
                  onClick={() => openTrial(`${c.name}, ${GYM.hours[day].day} ${clock(c.h, c.m)}`)}
                >
                  Try this class
                </Button>
              </Row>
            );
          })}
          {!rows.length && (
            <li className="py-16 text-center text-muted">
              No {kind.toLowerCase()} classes on {GYM.hours[day].day}.{" "}
              <button type="button" onClick={() => setKind("All")} className="font-medium text-ink underline underline-offset-4">Show every class</button>
            </li>
          )}
        </ul>
      </div>
    </Widen>
  );
}
