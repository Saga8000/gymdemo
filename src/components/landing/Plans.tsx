"use client";

import { useScroll } from "framer-motion";
import { Check } from "lucide-react";
import { useRef } from "react";
import { cx } from "@/components/ui";
import { LiftButton } from "@/components/ui/lift";
import { PLAN_COPY } from "@/config/gym";
import { inr, plural } from "@/lib/format";
import { DEFAULT_PLANS } from "@/lib/seed";
import { useDB } from "@/lib/store";
import { Deal, Title, Widen } from "./Scroll";
import { useTrial } from "./trial";

const FALLBACK = { pitch: "Full access for the length of the plan.", perks: ["Every zone, all opening hours"] };
const length = (d: number) => (d % 365 === 0 ? plural(d / 365, "year") : d % 30 === 0 ? plural(d / 30, "month") : plural(d, "day"));

/** Reads the live plans, so a price changed in the admin panel changes here */
export function Plans() {
  const openTrial = useTrial();
  const plans = (useDB()?.plans ?? DEFAULT_PLANS).filter((p) => p.active);
  const base = plans.find((p) => p.durationDays === 30);
  const table = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: table, offset: ["start 0.95", "start 0.38"] });
  const featured = Math.floor((plans.length - 1) / 2);

  return (
    <Widen id="plans">
      <div className="wrap overflow-x-clip py-24 lg:py-36">
        <Title text="Pick how long you’re in for" className="max-w-[14ch]" />
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">No joining fee. Every plan starts with a free trial session, so you can decide after you&rsquo;ve trained here.</p>

        <div ref={table} className={cx("mt-12 grid gap-4 lg:mt-20 lg:gap-5", plans.length > 3 ? "md:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3")}>
          {plans.map((p, i) => {
            const copy = PLAN_COPY[p.name] ?? FALLBACK;
            const hot = i === featured && plans.length > 1;
            const months = Math.round(p.durationDays / 30.4167);
            const monthly = p.amountPaise / Math.max(1, months);
            const saved = base && months > 1 ? base.amountPaise * months - p.amountPaise : 0;
            return (
              <Deal key={p.id} p={scrollYProgress} i={i} of={plans.length} className={cx("gloss flex flex-col rounded-2xl p-7 lg:p-8", hot ? "bg-brand text-onbrand lg:-my-7 lg:py-[3.75rem]" : "border border-white/10 bg-raised2")}>
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className={cx("mt-1 leading-relaxed", hot ? "text-onbrand/80" : "text-muted")}>{copy.pitch}</p>
                <p className="mt-8 text-6xl font-semibold tracking-[-0.045em]">{inr(p.amountPaise)}</p>
                <p className={cx("mt-2", hot ? "text-onbrand/80" : "text-muted")}>
                  for {length(p.durationDays)}{months > 1 && `, about ${inr(monthly)} a month`}
                </p>
                <p className="mt-1 min-h-6 font-medium">{saved > 0 && `Saves ${inr(saved)} over paying monthly`}</p>
                <ul className="mb-9 mt-6 space-y-3">
                  {copy.perks.map((perk) => (
                    <li key={perk} className="flex gap-3 leading-snug"><Check size={18} strokeWidth={2.5} className={cx("mt-0.5 shrink-0", !hot && "text-brand")} aria-hidden />{perk}</li>
                  ))}
                </ul>
                <LiftButton tone={hot ? "dark" : "line"} className="mt-auto" onClick={() => openTrial(`${p.name} plan, ${inr(p.amountPaise)}`)}>
                  Join {p.name.toLowerCase()}
                </LiftButton>
              </Deal>
            );
          })}
        </div>
      </div>
    </Widen>
  );
}
