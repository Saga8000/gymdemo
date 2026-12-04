"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useLoaded } from "@/components/loader/Loader";
import { glide, scrollSpeed as speed } from "./motion";

// Smooth scrolling plus real refraction: an SVG displacement map used as a backdrop filter,
// so live page content (text, photos, the 3D barbell) bends behind it.
// Only Chromium browsers can do that. Others get a plain frosted blur.

export function canRefract() {
  return /Chrom(e|ium)\//.test(navigator.userAgent) && matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SmoothScroll() {
  const loaded = useLoaded();
  useEffect(() => {
    if (!loaded || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.095, anchors: true, prevent: (el) => !!el.closest("dialog") });
    const plain = glide.to;
    glide.to = (y) => lenis.scrollTo(y, { duration: 1.2 });
    lenis.on("scroll", (l: Lenis) => (speed.now = l.velocity));
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      glide.to = plain;
      speed.now = 0;
    };
  }, [loaded]);
  return null;
}

type Bend = (x: number, y: number, w: number, h: number) => [number, number];

/** Paints how far each point should bend: red is sideways, green is up and down, mid-grey is not at all */
function paintMap(w: number, h: number, bend: Bend) {
  const s = Math.min(1, 720 / w);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s));
  c.height = Math.max(1, Math.round(h * s));
  const g = c.getContext("2d")!;
  const img = g.createImageData(c.width, c.height);
  for (let y = 0, i = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++, i += 4) {
      const [dx, dy] = bend((x + 0.5) / s, (y + 0.5) / s, w, h);
      img.data[i] = 127.5 + 127.5 * dx;
      img.data[i + 1] = 127.5 + 127.5 * dy;
      img.data[i + 2] = 127;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

const SPLIT = [1, 0.9]; // red bends a little more than green and blue, which gives the coloured fringe
const ONLY = ["1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", "0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"];

/** Sizes a refraction filter to an element. Returns the filter's id once it's ready. */
function useGlass(box: RefObject<HTMLElement | null>, bend: Bend) {
  const base = "glass" + useId().replace(/[^a-z0-9]/gi, "");
  const [map, setMap] = useState<{ w: number; h: number; href: string; id: string } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !canRefract()) return;
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => {
        const w = el.offsetWidth, h = el.offsetHeight;
        if (w && h) setMap({ w, h, href: paintMap(w, h, bend), id: `${base}-${w}x${h}` });
      }, 60);
    });
    ro.observe(el);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [box, bend, base]);
  return map;
}

function GlassFilter({ map, scale, blur = 0, split = true, bends }: { map: NonNullable<ReturnType<typeof useGlass>>; scale: number; blur?: number; split?: boolean; bends?: RefObject<(SVGFEDisplacementMapElement | null)[]> }) {
  const area = { x: 0, y: 0, width: map.w, height: map.h };
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id={map.id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB" {...area}>
        <feImage href={map.href} preserveAspectRatio="none" result="map" {...area} />
        {blur > 0 && <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />}
        {!split && <feDisplacementMap in={blur ? "soft" : "SourceGraphic"} in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" />}
        {split && SPLIT.flatMap((k, i) => [
          <feDisplacementMap key={`d${i}`} ref={(el) => { if (bends?.current) bends.current[i] = el; }} in={blur ? "soft" : "SourceGraphic"} in2="map" scale={scale * k} xChannelSelector="R" yChannelSelector="G" result={`d${i}`} />,
          <feColorMatrix key={`c${i}`} in={`d${i}`} type="matrix" values={ONLY[i]} result={`c${i}`} />,
        ])}
        {split && <feBlend in="c0" in2="c1" mode="screen" />}
      </filter>
    </svg>
  );
}

/* Edge: content stretches and swells as it rolls up over the bottom of the screen */

const MAX_BEND = 0.72; // share of the band's height, below the point where text would fold over itself
const bottomEdge: Bend = (x, y, w, h) => {
  const t = (y / h) ** 2;
  return [-((x - w / 2) / (w / 2)) * t * 0.55, -t];
};

export function GlassEdge() {
  const box = useRef<HTMLDivElement>(null);
  const bends = useRef<(SVGFEDisplacementMapElement | null)[]>([]);
  const map = useGlass(box, bottomEdge);

  useEffect(() => {
    const el = box.current;
    if (!el || !map) return;
    let raf = 0, amount = 0, on = false, last = performance.now();
    const loop = (now: number) => {
      const want = Math.min(1, Math.abs(speed.now) / 32);
      // quick to bend, slow to settle, at the same pace on any screen
      amount += (want - amount) * (1 - Math.exp(-(now - last) / (want > amount ? 90 : 230)));
      last = now;
      const show = amount > 0.012;
      if (show) bends.current.forEach((d, i) => d?.setAttribute("scale", (amount * map.h * MAX_BEND * SPLIT[i]).toFixed(1)));
      if (show !== on) {
        on = show;
        // no filter at all while the page is still, so it costs nothing and text is untouched
        el.style.backdropFilter = on ? `url(#${map.id})` : "";
      }
      el.style.setProperty("--sheen", (amount * 0.9).toFixed(3));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      el.style.backdropFilter = "";
    };
  }, [map]);

  return (
    <>
      {map && <GlassFilter map={map} scale={0} bends={bends} />}
      <div ref={box} aria-hidden data-edge className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[26vh]">
        <div className="absolute inset-0 bg-gradient-to-t from-white/[0.09] via-white/[0.02] to-transparent opacity-[var(--sheen,0)]" />
      </div>
    </>
  );
}

/* Pane: a slab with a rounded, bevelled rim. Light bends at the rim and passes straight through the middle. */

const RADIUS = 18, BEVEL = 26;
const bevel: Bend = (x, y, w, h) => {
  const qx = Math.abs(x - w / 2) - (w / 2 - RADIUS), qy = Math.abs(y - h / 2) - (h / 2 - RADIUS);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
  const depth = RADIUS - (len + Math.min(Math.max(qx, qy), 0)); // distance in from the rim
  const k = Math.max(0, 1 - depth / BEVEL) ** 2;
  if (!k) return [0, 0];
  const [nx, ny] = len > 0 ? [ox / len, oy / len] : qx > qy ? [1, 0] : [0, 1];
  return [-Math.sign(x - w / 2) * nx * k, -Math.sign(y - h / 2) * ny * k];
};

export function GlassPane({ on }: { on: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useGlass(box, bevel);
  return (
    <>
      {map && <GlassFilter map={map} scale={56} blur={2.4} split={false} />}
      <div
        ref={box} aria-hidden style={map && on ? { backdropFilter: `url(#${map.id})` } : undefined}
        className={`absolute inset-0 -z-10 rounded-[18px] transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"} ${map ? "bg-gradient-to-b from-white/[0.14] to-bg/65" : "bg-gradient-to-b from-white/[0.16] to-bg/55 backdrop-blur-xl backdrop-saturate-150"} shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_0_0_1px_rgb(255_255_255/0.09),inset_0_-10px_24px_rgb(255_255_255/0.04),0_12px_40px_rgb(0_0_0/0.35)]`}
      />
    </>
  );
}
