"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Ring } from "@/components/ui/ring";
import { cx } from "@/components/ui";
import { LiftLink } from "@/components/ui/lift";
import { useOrgName } from "@/components/brand";
import { inr } from "@/lib/format";
import { DEFAULT_PLANS } from "@/lib/seed";
import { useDB } from "@/lib/store";
import { Title } from "./Scroll";

function Panel({ i, className, title, text, children }: { i: number; className?: string; title: string; text: string; children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <motion.article
      initial={still ? false : { opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className={cx("glass flex flex-col justify-between gap-10 overflow-hidden rounded-2xl p-6 sm:p-8", className)}
    >
      <div aria-hidden>{children}</div>
      <div>
        <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-2 max-w-[44ch] leading-relaxed text-muted">{text}</p>
      </div>
    </motion.article>
  );
}

export function Membership() {
  const gym = useOrgName();
  const fee = inr((useDB()?.plans ?? DEFAULT_PLANS)[0].amountPaise);
  return (
    <section aria-labelledby="membership" className="wrap py-24 lg:py-36">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6 lg:mb-14">
        <Title id="membership" text="No paperwork between you and the rack" className="max-w-[15ch]" />
        <LiftLink href="/login" tone="line">Open the member portal</LiftLink>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        <Panel i={0} className="lg:col-span-5" title="See exactly where you stand" text="Your plan, the day it ends and every payment you've made, in one place on your phone.">
          <div className="flex items-center gap-6">
            <Ring value={12 / 30} size={148} label="">
              <p className="text-4xl font-semibold tracking-tight">12</p>
              <p className="text-sm text-muted">days left</p>
            </Ring>
            <div>
              <p className="text-lg font-semibold">Monthly</p>
              <p className="text-muted">{fee} a month</p>
            </div>
          </div>
        </Panel>
        <Panel i={1} className="lg:col-span-4" title="A nudge before it's due" text="One WhatsApp message with your amount, your date and a link to pay. Never more than one a day.">
          <div className="max-w-[300px] rounded-2xl rounded-tl-sm bg-[#1f3b2f] p-4 text-[15px] leading-relaxed text-ink">
            Hi Aarav, your {gym} membership fee of {fee} is due on Friday. Pay here: <span className="underline">powergym.example/pay</span>
          </div>
        </Panel>
        <Panel i={2} className="md:col-span-2 lg:col-span-3" title="Paid in a few taps" text="UPI, card or net banking. Your new end date shows straight away.">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <span className="grid size-16 place-items-center rounded-full bg-good text-bg"><Check size={30} strokeWidth={3} /></span>
            <p><span className="block text-3xl font-semibold tracking-tight">{fee}</span><span className="text-muted">Paid with UPI</span></p>
          </div>
        </Panel>
      </div>
    </section>
  );
}
