"use client";

import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { cx } from "@/components/ui";
import { LiftButton, PlateMark } from "@/components/ui/lift";
import { Wordmark, useOrgName } from "@/components/brand";
import { GYM, clock } from "@/config/gym";
import { phonePretty } from "@/lib/format";
import { useGymTime } from "./Classes";
import { Title, useWide } from "./Scroll";
import { useTrial } from "./trial";

const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Visit() {
  const now = useGymTime();
  const gym = useOrgName();
  const { lat, lon } = GYM.map;
  // the map opens outwards from the gym
  const map = useRef<HTMLDivElement>(null), still = useReducedMotion(), wide = useWide();
  const { scrollYProgress } = useScroll({ target: map, offset: ["start 0.85", "start 0.1"] });
  const spread = useTransform(scrollYProgress, [0, 1], [7, 78]);
  const circle = useMotionTemplate`circle(${spread}% at 50% 50%)`;
  const edge = useTransform(scrollYProgress, [0, 0.55], [24, 0]), round = useTransform(scrollYProgress, [0, 0.55], [60, 0]);
  const card = useMotionTemplate`inset(${edge}% round ${round}px)`; // on a phone it opens as a card, sooner
  const clipPath = wide ? circle : card;
  const today = now && GYM.hours[now.day];
  const open = !!today && now.mins >= today.open * 60 && now.mins < today.close * 60;
  const tomorrow = now && GYM.hours[(now.day + 1) % 7];
  const status = !today || !tomorrow ? "" : open ? `Open now until ${clock(today.close)}` : now.mins < today.open * 60 ? `Opens today at ${clock(today.open)}` : `Opens tomorrow at ${clock(tomorrow.open)}`;

  return (
    <section id="visit" className="border-t border-white/10">
      <div className="grid lg:grid-cols-2">
        <div className="px-5 py-20 sm:px-8 lg:py-28 lg:pl-[max(3rem,calc((100vw-1320px)/2+3rem))] lg:pr-16">
          <Title text="Come and see it" />
          <p className="mt-6 max-w-[34ch] text-lg leading-relaxed">{GYM.address}</p>
          <p className="mt-2 flex min-h-7 items-center gap-2.5 text-lg font-medium">
            {status && <span aria-hidden className={cx("size-2.5 rounded-full", open ? "bg-good" : "bg-faint")} />}{status}
          </p>
          <table className="mt-8 w-full max-w-md">
            <caption className="sr-only">Opening hours</caption>
            <tbody>
              {ORDER.map((d) => {
                const h = GYM.hours[d], on = now?.day === d;
                return (
                  <tr key={d} className={cx("border-b border-white/10", on ? "font-semibold text-ink" : "text-muted")}>
                    <th scope="row" className="py-2.5 text-left font-[inherit]">{h.day}</th>
                    <td className="py-2.5 text-right tabular-nums">{clock(h.open)} to {clock(h.close)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div ref={map} className="relative min-h-[380px]">
          <motion.div style={still ? undefined : { clipPath }} className="absolute inset-0 bg-raised">
          <iframe
            title={`Map showing ${gym} in ${GYM.area}`} loading="lazy" className="absolute inset-0 size-full [@media(pointer:coarse)]:pointer-events-none [filter:invert(0.92)_hue-rotate(180deg)_grayscale(0.75)_contrast(0.9)]"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.012}%2C${lat - 0.007}%2C${lon + 0.012}%2C${lat + 0.007}&layer=mapnik&marker=${lat}%2C${lon}`}
          />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const openTrial = useTrial();
  const gym = useOrgName();
  // a big plate rolls in from the right as you reach the end of the page
  const band = useRef<HTMLDivElement>(null), still = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: band, offset: ["start 1", "end 0.9"] });
  const x = useTransform(p, [0, 1], ["115%", "0%"]), rotate = useTransform(p, [0, 1], [132, 0]);
  return (
    <footer className="bg-brand text-onbrand">
      <div ref={band} className="relative overflow-hidden">
        <motion.div aria-hidden style={still ? undefined : { x }} className="absolute -right-32 bottom-6 aspect-square h-60 md:-right-[18%] md:bottom-0 md:h-[112%] [--mark:rgb(var(--brand))] [--plate:#0b0b0f] lg:right-[-6%]">
          <motion.div style={still ? undefined : { rotate }} className="size-full"><PlateMark name={gym} className="size-full" /></motion.div>
        </motion.div>
        <div className="wrap relative py-16 lg:py-24">
          <Title text="Your first session is free." className="max-w-[9ch] !text-[clamp(3rem,8.4vw,7.6rem)]" />
          <LiftButton tone="dark" className="mt-9 lg:mt-12" onClick={() => openTrial()}>Book a free trial</LiftButton>
        </div>
      </div>
      <div className="bg-bg text-ink">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-10">
          <Wordmark />
          <ul className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] text-muted">
            <li><button type="button" className="hover:text-ink" onClick={() => openTrial("A question")}>WhatsApp {phonePretty(`+${GYM.whatsapp}`)}</button></li>
          </ul>
        </div>
        <p className="wrap pb-10 text-sm text-faint">Demo website. The coaches, reviews, prices and address are sample content. Photos from Unsplash.</p>
      </div>
    </footer>
  );
}
