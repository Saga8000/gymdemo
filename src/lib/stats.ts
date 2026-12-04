import { DAY, startOfDay } from "./format";
import type { DB, Payment } from "./types";

// The same figures the blueprint's /api/dashboard will return (section 10)
export const isOpen = (p: Payment) => p.status === "PENDING" || p.status === "OVERDUE";
const sum = (ps: Payment[]) => ps.reduce((s, p) => s + p.amountPaise, 0);

export function dashboard(db: DB) {
  const now = new Date();
  const month = (back: number) => new Date(now.getFullYear(), now.getMonth() - back, 1).getTime();
  const paid = db.payments.filter((p) => p.status === "PAID" && p.paidAt);
  const time = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

  const months = Array.from({ length: 12 }, (_, i) => {
    const back = 11 - i, from = month(back), to = month(back - 1);
    const d = new Date(from);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-IN", { month: "short" }),
      full: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      revenue: sum(paid.filter((p) => time(p.paidAt) >= from && time(p.paidAt) < to)),
      joined: db.members.filter((m) => time(m.startDate) >= from && time(m.startDate) < to).length,
      active: db.members.filter((m) => time(m.startDate) < to && time(m.endDate) >= Math.min(from + 14 * DAY, now.getTime())).length,
    };
  });

  const today = startOfDay(now).getTime();
  const pending = db.payments.filter((p) => p.status === "PENDING");
  const overdue = db.payments.filter((p) => p.status === "OVERDUE");
  const paidThisMonth = paid.filter((p) => time(p.paidAt) >= month(0));
  // same number of days into last month, so a half-finished month is compared fairly
  const lastToDate = sum(paid.filter((p) => time(p.paidAt) >= month(1) && time(p.paidAt) < Math.min(month(1) + (now.getTime() - month(0)), month(0))));
  const active = db.members.filter((m) => m.active);

  return {
    months,
    active: active.length,
    collected: sum(paidThisMonth),
    collectedCount: paidThisMonth.length,
    collectedDelta: lastToDate ? (sum(paidThisMonth) - lastToDate) / lastToDate : null,
    pending: sum(pending), pendingCount: pending.length,
    overdue: sum(overdue), overdueCount: overdue.length,
    expiring: active.filter((m) => { const e = startOfDay(m.endDate ?? 0).getTime(); return e >= today && e <= today + 7 * DAY; }).length,
    joined: months[11].joined,
    joinedLast: months[10].joined,
    dueThisWeek: [...overdue, ...pending.filter((p) => time(p.dueDate) <= today + 8 * DAY)].sort((a, b) => time(a.dueDate) - time(b.dueDate)),
    recent: [...paid].sort((a, b) => time(b.paidAt) - time(a.paidAt)).slice(0, 6),
    split: db.plans.map((p) => ({ id: p.id, name: p.name, value: active.filter((m) => m.planId === p.id).length })).filter((x) => x.value),
  };
}
