"use client";

import Link from "next/link";
import { BellRing, Download, UserPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { JoinsChart, PLAN_COLORS, RevenueChart, STATUS_COLORS, ShareChart, Spark } from "@/components/admin/charts";
import { MemberDrawer, PayModal } from "@/components/admin/forms";
import { PageHead } from "@/components/admin/Shell";
import { Avatar, Button, Card, Empty, StatusBadge, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { exportExcel } from "@/lib/excel";
import { METHOD_LABEL, dateTime, inr, inrCompact, phonePretty, plural, relativeDay } from "@/lib/format";
import { dashboard } from "@/lib/stats";
import { handleEnquiry, remindedToday, sendReminders, useDB } from "@/lib/store";
import type { Enquiry } from "@/lib/types";

const Stat = ({ label, value, note, tone, href, trend }: { label: string; value: string; note: ReactNode; tone?: string; href: string; trend?: number[] }) => (
  <Link href={href} className="group rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition-colors hover:border-white/25 hover:bg-white/[0.06] sm:p-5">
    <p className="text-[15px] text-muted">{label}</p>
    <div className="mt-1.5 flex items-end justify-between gap-3">
      <p className="text-[1.7rem] font-semibold leading-none tracking-tight sm:text-[2.1rem]">{value}</p>
      {trend && <span className="hidden sm:block"><Spark values={trend} /></span>}
    </div>
    <p className={cx("mt-3 text-sm", tone ?? "text-muted")}>{note}</p>
  </Link>
);

const Head = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="flex min-h-11 flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2>{children}</header>
);

export default function Dashboard() {
  const db = useDB();
  const [pay, setPay] = useState<string | null>(null);
  const [lead, setLead] = useState<Enquiry | null>(null);
  if (!db) return null;
  const d = dashboard(db);
  const t = TYPES[db.settings.businessType];
  const who = (id: string) => db.members.find((m) => m.id === id)!;
  const leads = db.enquiries.filter((e) => !e.handled);
  const waiting = d.dueThisWeek.filter((p) => !remindedToday(db, p.memberId));
  const remind = (ids: string[]) => {
    const n = sendReminders(ids);
    toast(n ? `${plural(n, "reminder")} logged as sent` : "Already reminded today", n ? "good" : "info");
  };
  const delta = d.collectedDelta;

  return (
    <>
      <PageHead title="Dashboard" text={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}>
        <Button variant="quiet" onClick={() => exportExcel(db, "payments").then(() => toast("Payments exported"))}><Download size={17} aria-hidden />Export to Excel</Button>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <Stat label="Collected this month" value={inrCompact(d.collected)} href="/admin/payments?status=PAID" trend={d.months.map((m) => m.revenue)}
          note={delta === null ? plural(d.collectedCount, "payment") : `${delta >= 0 ? "Up" : "Down"} ${Math.abs(Math.round(delta * 100))}% on the same days last month`} />
        <Stat label={`Active ${t.people.toLowerCase()}`} value={String(d.active)} href="/admin/members" trend={d.months.map((m) => m.active)} note={`${d.joined} joined this month`} />
        <Stat label="Overdue" value={inrCompact(d.overdue)} href="/admin/payments?status=OVERDUE" note={plural(d.overdueCount, "fee")} tone={d.overdueCount ? "text-bad" : undefined} />
        <Stat label="Pending" value={inrCompact(d.pending)} href="/admin/payments?status=PENDING" note={plural(d.pendingCount, "fee")} tone={d.pendingCount ? "text-warn" : undefined} />
        <Stat label="Ending in the next 7 days" value={String(d.expiring)} href="/admin/members?show=expiring" note={`${t.plan}s to renew`} />
        <Stat label={`New ${t.people.toLowerCase()} this month`} value={String(d.joined)} href="/admin/members?show=new" trend={d.months.map((m) => m.joined)} note={`${d.joinedLast} last month`} />
      </div>

      {leads.length > 0 && (
        <Card className="mt-4 border-brand/40 bg-brand/[0.07] p-5">
          <Head title={`${plural(leads.length, "trial request")} from your website`} />
          <ul className="mt-2 divide-y divide-white/10">
            {leads.slice(0, 4).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
                <div className="min-w-[200px] flex-1"><p className="font-medium">{e.name}</p><p className="text-sm text-muted">{phonePretty(e.phone)}, {dateTime(e.createdAt)}</p></div>
                <p className="min-w-[200px] flex-1 text-[15px]">{e.interest}</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setLead(e)}><UserPlus size={16} aria-hidden />Add as {t.person.toLowerCase()}</Button>
                  <Button size="sm" variant="ghost" onClick={() => { handleEnquiry(e.id); toast("Request cleared"); }}>Clear</Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card className="flex flex-col p-5 xl:col-span-8"><Head title="Revenue, last 12 months" /><div className="relative mt-2 min-h-[270px] flex-1"><RevenueChart data={d.months} /></div></Card>
        <Card className="p-5 xl:col-span-4">
          <Head title="Fees this month" />
          <div className="mt-5 xl:mt-8">
            <ShareChart
              hole label="Fees this month" format={inrCompact} centre={<><p className="text-sm text-muted">Collected</p><p className="text-xl font-semibold tracking-tight">{Math.round((d.collected / (d.collected + d.pending + d.overdue || 1)) * 100)}%</p></>}
              data={[
                { name: "Paid", value: d.collected, color: STATUS_COLORS.Paid, note: plural(d.collectedCount, "fee") },
                { name: "Pending", value: d.pending, color: STATUS_COLORS.Pending, note: plural(d.pendingCount, "fee") },
                { name: "Overdue", value: d.overdue, color: STATUS_COLORS.Overdue, note: plural(d.overdueCount, "fee") },
              ]}
            />
          </div>
        </Card>

        <Card className="overflow-hidden xl:col-span-8">
          <div className="px-5 pt-4">
            <Head title="Fees due this week">
              {d.dueThisWeek.length > 0 && <Button size="sm" variant="quiet" disabled={!waiting.length} onClick={() => remind(waiting.map((p) => p.id))}><BellRing size={16} aria-hidden />{waiting.length ? `Remind all ${waiting.length}` : "All reminded today"}</Button>}
            </Head>
          </div>
          {d.dueThisWeek.length ? (
            <ul className="mt-2 max-h-[432px] divide-y divide-white/10 overflow-y-auto">
              {d.dueThisWeek.map((p) => {
                const m = who(p.memberId), done = remindedToday(db, m.id);
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-5 py-3">
                    <Link href={`/admin/members/view?id=${m.id}`} className="min-w-[160px] flex-1 rounded font-medium hover:underline">{m.name}<span className="block text-sm font-normal text-muted">{relativeDay(p.dueDate)}</span></Link>
                    <StatusBadge status={p.status} />
                    <span className="w-20 text-right font-semibold tabular-nums">{inr(p.amountPaise)}</span>
                    <span className="flex w-full gap-2 sm:w-auto">
                      <Button size="sm" variant="ghost" disabled={done} onClick={() => remind([p.id])} className="flex-1 border border-white/15 sm:w-32 sm:flex-none">{done ? "Reminded" : "Send reminder"}</Button>
                      <Button size="sm" variant="quiet" onClick={() => setPay(p.id)} className="flex-1 sm:flex-none">Mark as paid</Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty title="Nothing due this week">Every fee is in. New ones appear here a week before they&rsquo;re due.</Empty>}
        </Card>

        <Card className="p-5 xl:col-span-4">
          <Head title="Recent payments"><Link href="/admin/payments" className="rounded text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">See all</Link></Head>
          <ul className="mt-2 divide-y divide-white/10">
            {d.recent.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Avatar name={who(p.memberId).name} />
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{who(p.memberId).name}</p><p className="text-sm text-muted">{p.method && METHOD_LABEL[p.method]}, {dateTime(p.paidAt!)}</p></div>
                <p className="font-semibold tabular-nums">{inr(p.amountPaise)}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 xl:col-span-7"><Head title={`New ${t.people.toLowerCase()} by month`} /><div className="mt-2"><JoinsChart data={d.months} people={t.people.toLowerCase()} /></div></Card>
        <Card className="p-5 xl:col-span-5">
          <Head title={`Active ${t.people.toLowerCase()} by plan`} />
          <div className="mt-6"><ShareChart label="Plan split" format={String} data={d.split.map((s) => ({ name: s.name, value: s.value, color: PLAN_COLORS[db.plans.findIndex((p) => p.id === s.id) % 4], note: `${Math.round((s.value / d.active) * 100)}%` }))} /></div>
        </Card>
      </div>

      <PayModal paymentId={pay} onClose={() => setPay(null)} />
      <MemberDrawer open={!!lead} prefill={lead ? { name: lead.name, phone: lead.phone, notes: `Asked about: ${lead.interest}` } : undefined} onClose={() => setLead(null)} onAdded={() => lead && handleEnquiry(lead.id)} />
    </>
  );
}
