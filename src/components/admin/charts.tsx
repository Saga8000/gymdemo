"use client";

import type { ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useReducedMotion } from "framer-motion";
import { inr, inrCompact } from "@/lib/format";

type Month = { key: string; label: string; full: string; revenue: number; joined: number };

const AXIS = { fill: "#a3a2ab", fontSize: 13 };
const GRID = "rgb(255 255 255 / 0.08)";
const BRAND = "rgb(var(--brand))";
const SURFACE = "#131317";

/** Checked with the dataviz palette validator on the dark surface. Fixed per plan, never by rank. */
export const PLAN_COLORS = ["#e76624", "#338ced", "#00a888", "#d28e05"];
export const STATUS_COLORS = { Paid: "#3ecf5b", Pending: "#fbb315", Overdue: "#ff6b66" };

const Tip = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-lg border border-white/15 bg-raised2 px-3.5 py-2.5 shadow-2xl">
    <p className="text-sm text-muted">{title}</p>
    <p className="font-semibold text-ink">{children}</p>
  </div>
);

const Frame = ({ label, height, fill, children }: { label: string; height: number; fill?: boolean; children: ReactNode }) => (
  <div role="img" aria-label={label} style={fill ? undefined : { height }} className={fill ? "absolute inset-0" : "w-full"}>
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height }}>{children as React.ReactElement}</ResponsiveContainer>
  </div>
);

export function RevenueChart({ data }: { data: Month[] }) {
  const still = !!useReducedMotion();
  return (
    <Frame height={270} fill label={`Revenue for the last 12 months, ending with ${inr(data[11].revenue)} so far in ${data[11].full}`}>
      <AreaChart data={data} margin={{ top: 12, right: 10, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} dy={8} height={32} interval="preserveStartEnd" minTickGap={14} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} width={58} tickFormatter={(v: number) => (v ? inrCompact(v).replace(/,000$/, "K") : "0")} />
        <Tooltip cursor={{ stroke: "rgb(255 255 255 / 0.35)", strokeWidth: 1 }} content={({ active, payload }) => { const d = payload?.[0]?.payload as Month | undefined; return active && d ? <Tip title={d.full}>{inr(d.revenue)}</Tip> : null; }} />
        <Area type="monotone" dataKey="revenue" stroke={BRAND} strokeWidth={2} fill={BRAND} fillOpacity={0.12} activeDot={{ r: 5, fill: BRAND, stroke: SURFACE, strokeWidth: 2 }} isAnimationActive={!still} animationDuration={700} />
      </AreaChart>
    </Frame>
  );
}

export function JoinsChart({ data, people }: { data: Month[]; people: string }) {
  const still = !!useReducedMotion();
  return (
    <Frame height={220} label={`New ${people} per month for the last 12 months, ${data[11].joined} so far this month`}>
      <BarChart data={data} margin={{ top: 12, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} dy={8} height={32} interval="preserveStartEnd" minTickGap={8} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
        <Tooltip cursor={{ fill: "rgb(255 255 255 / 0.05)" }} content={({ active, payload }) => { const d = payload?.[0]?.payload as Month | undefined; return active && d ? <Tip title={d.full}>{d.joined} joined</Tip> : null; }} />
        <Bar dataKey="joined" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={!still} animationDuration={600} />
      </BarChart>
    </Frame>
  );
}

/** Donut or pie with its numbers written out beside it, so colour never carries the meaning alone */
export function ShareChart({ data, hole, label, format, centre }: { data: { name: string; value: number; color: string; note?: string }[]; hole?: boolean; label: string; format: (v: number) => string; centre?: ReactNode }) {
  const still = !!useReducedMotion();
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      <div className="relative mx-auto size-[172px] shrink-0 sm:mx-0">
        <Frame height={172} label={`${label}: ${data.map((d) => `${d.name} ${format(d.value)}`).join(", ")}`}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={hole ? 62 : 0} outerRadius={84} startAngle={90} endAngle={-270} stroke={SURFACE} strokeWidth={2} isAnimationActive={!still} animationDuration={600}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip content={({ active, payload }) => (active && payload?.[0] ? <Tip title={String(payload[0].name)}>{format(Number(payload[0].value))}</Tip> : null)} wrapperStyle={{ zIndex: 10 }} />
          </PieChart>
        </Frame>
        {centre && <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">{centre}</div>}
      </div>
      <ul className="min-w-[150px] flex-1 space-y-3">
        {data.map((d) => (
          <li key={d.name} className="flex items-baseline gap-2.5">
            <span aria-hidden className="size-2.5 shrink-0 translate-y-px rounded-full" style={{ background: d.color }} />
            <span className="text-muted">{d.name}</span>
            <span className="ml-auto text-right font-semibold tabular-nums">{format(d.value)}{d.note && <span className="block text-sm font-normal text-muted">{d.note}</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 12-point trend for a stat card: quiet line, current month in the accent */
export function Spark({ values }: { values: number[] }) {
  const W = 96, H = 34, max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => [4 + (i / (values.length - 1)) * (W - 8), H - 5 - ((v - min) / (max - min || 1)) * (H - 10)]);
  const [x, y] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden className="shrink-0">
      <polyline points={pts.map((p) => p.join()).join(" ")} fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r="4" fill={BRAND} />
    </svg>
  );
}

