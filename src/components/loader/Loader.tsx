"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BAR, ELBOW, EYES, FIST, FOREARM, PLATES, SHOULDER, TRICEP, UPPER, armFrame } from "./arm";

// The percentage follows three real things: the page, its fonts and the 3D barbell.
const STEPS = ["page", "fonts", "scene"] as const;
type Step = (typeof STEPS)[number];
const MIN_MS = 2300; // long enough to see the arm work
const MAX_MS = 9000; // never hold a visitor longer than this
const HOLD_MS = 800; // the flex at 100%

const done = new Set<Step>();
export const stepDone = (s: Step) => void done.add(s);

// Stays true when someone comes back from another page, so it only plays on a real load
let loaded = false;
const subs = new Set<() => void>();
const finish = () => {
  loaded = true;
  subs.forEach((s) => s());
};
/** True once the loading screen starts to lift */
export const useLoaded = () => useSyncExternalStore((l) => (subs.add(l), () => void subs.delete(l)), () => loaded, () => false);

const LINE = "#6a6a74";

/** Every shape is drawn twice: outlined, then filled black on top, which leaves one clean outline */
function Upper({ bicep }: { bicep: (el: SVGEllipseElement | null) => void }) {
  return (
    <>
      <circle {...SHOULDER} />
      <path d={UPPER} />
      <ellipse {...TRICEP} />
      <ellipse ref={bicep} cx={108} cy={150} rx={40} ry={15} />
      <circle cx={ELBOW.x} cy={ELBOW.y} r={20} />
    </>
  );
}

export function Loader() {
  const isLoaded = useLoaded();
  const [gone, setGone] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const plates = useRef<SVGGElement>(null);
  const bicep = useRef<(SVGEllipseElement | null)[]>([]);
  const fore = useRef<(SVGGElement | null)[]>([]);
  const eyes = useRef<(SVGEllipseElement | null)[]>([]);

  useEffect(() => {
    if (loaded) {
      setGone(true);
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    document.fonts.ready.then(() => stepDone("fonts"));
    const onLoad = () => stepDone("page");
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);

    const t0 = performance.now();
    let shown = 0;
    let last = t0;
    let raf = 0;
    let full = 0; // when it reached 100%

    const tick = (now: number) => {
      const ms = now - t0;
      const all = done.size === STEPS.length || ms > MAX_MS;
      // while waiting on a step, keep creeping towards it without ever claiming it
      const target = all ? 1 : (done.size + 0.85 * (1 - Math.exp(-ms / 2500))) / STEPS.length;
      const cap = Math.min(1, ms / MIN_MS);
      shown = Math.max(shown, Math.min(cap, shown + (target - shown) * (1 - Math.exp(-(now - last) / 160))));
      last = now;
      if (all && cap === 1 && shown > 0.985) shown = 1;
      if (shown === 1 && !full) full = now;
      const flex = full ? 1 - Math.pow(1 - Math.min(1, (now - full) / 320), 3) : 0;

      const f = armFrame(shown, still ? 0 : full ? full - t0 : ms, flex);
      fore.current.forEach((g) => g?.setAttribute("transform", `translate(${ELBOW.x} ${ELBOW.y}) rotate(${f.angle})`));
      bicep.current.forEach((e) => {
        e?.setAttribute("ry", String(f.bicepRy));
        e?.setAttribute("cy", String(f.bicepY));
      });
      eyes.current.forEach((e) => e?.setAttribute("ry", String(f.eyeRy)));
      const pct = Math.floor(shown * 100);
      if (num.current) num.current.textContent = String(pct);
      bar.current?.setAttribute("aria-valuenow", String(pct));

      if (full && plates.current) plates.current.style.opacity = "1";
      if (full && now - full > HOLD_MS) {
        root.style.overflow = "";
        finish();
      } else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // if drawing stalls on a very slow machine, let people in anyway
    const stuck = setTimeout(() => {
      if (loaded) return;
      root.style.overflow = "";
      finish();
    }, MAX_MS + 4000);
    return () => {
      clearTimeout(stuck);
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
      root.style.overflow = "";
    };
  }, []);

  // Remove it once it has slid away
  useEffect(() => {
    if (!isLoaded) return;
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [isLoaded]);

  if (gone) return null;

  const layers = [
    { key: "outline", props: { fill: "none", stroke: LINE, strokeWidth: 3.2, strokeLinejoin: "round" as const } },
    { key: "fill", props: { fill: "#000" } },
  ];

  return (
    <div className={`loader ${isLoaded ? "loader-up" : ""}`}>
      <noscript><style>{".loader{display:none!important}"}</style></noscript>
      <div ref={bar} role="progressbar" aria-label="Loading the website" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} className="flex flex-col items-center">
        <svg viewBox="16 18 298 186" aria-hidden className="w-[200px] sm:w-[230px]">
          {/* dumbbell sits behind the fist */}
          <g ref={(el) => void (fore.current[0] = el)} transform={`translate(${ELBOW.x} ${ELBOW.y}) rotate(-24)`}>
            <g fill="#000" stroke={LINE} strokeWidth={1.6}>
              <rect {...BAR} />
              {PLATES.map((p) => <rect key={p.y} {...p} />)}
            </g>
            <g ref={plates} fill="rgb(var(--brand))" style={{ opacity: 0, transition: "opacity 0.2s" }}>
              {PLATES.map((p) => <rect key={p.y} {...p} />)}
            </g>
          </g>
          {layers.map((l, i) => (
            <g key={l.key} {...l.props}>
              <Upper bicep={(el) => void (bicep.current[i] = el)} />
              <g ref={(el) => void (fore.current[i + 1] = el)} transform={`translate(${ELBOW.x} ${ELBOW.y}) rotate(-24)`}>
                <path d={FOREARM} />
                <rect {...FIST} />
              </g>
            </g>
          ))}
          {EYES.map((x, i) => <ellipse key={x} ref={(el) => void (eyes.current[i] = el)} cx={x} cy={164} rx={5} ry={5} fill="#fff" />)}
        </svg>
        <p className="loader-num" aria-hidden><span ref={num}>0</span><small>%</small></p>
      </div>
    </div>
  );
}
