"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Suspense, useState } from "react";
import { PayModal } from "@/components/admin/forms";
import { PageHead } from "@/components/admin/Shell";
import { Button, Card, Chips, Empty, IconButton, StatusBadge } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { exportExcel } from "@/lib/excel";
import { DAY, METHOD_LABEL, fullDate, inr, plural } from "@/lib/format";
import { can } from "@/lib/permissions";
import { isOpen } from "@/lib/stats";
import { useDB, useSession } from "@/lib/store";
import type { Payment } from "@/lib/types";

const PAGE = 12;
const STATUSES = { ALL: "All", OVERDUE: "Overdue", PENDING: "Pending", PAID: "Paid" } as const;
type Filter = keyof typeof STATUSES;
const RANGES = { "30": "Last 30 days", "90": "Last 90 days", "365": "Last 12 months", all: "All time" };
type Range = keyof typeof RANGES;

function Payments() {
  const db = useDB()!;
  const role = useSession()?.role;
  const asked = useSearchParams().get("status") as Filter | null;
  const [status, setStatus] = useState<Filter>(asked && asked in STATUSES ? asked : "ALL");
  const [range, setRange] = useState<Range>("90");
  const [page, setPage] = useState(0);
  const [pay, setPay] = useState<string | null>(null);

  const names = new Map(db.members.map((m) => [m.id, m.name]));
  const when = (p: Payment) => p.paidAt ?? p.dueDate;
  // unpaid fees always count, however old they are
  const inRange = db.payments.filter((p) => range === "all" || isOpen(p) || new Date(when(p)).getTime() > Date.now() - Number(range) * DAY);
  const matches = (f: Filter) => inRange.filter((p) => f === "ALL" || p.status === f);
  const rows = matches(status).sort((a, b) => when(b).localeCompare(when(a)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);

  return (
    <>
      <PageHead title="Payments" text={`${plural(rows.length, "payment")} worth ${inr(rows.reduce((s, p) => s + p.amountPaise, 0))}`}>
        {can(role, "export") && (
          <Button variant="quiet" onClick={() => exportExcel(db, "payments", new Set(rows.map((p) => p.id))).then(() => toast(`${plural(rows.length, "payment")} exported`))}>
            <Download size={17} aria-hidden />Export to Excel
          </Button>
        )}
      </PageHead>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Chips label="Status" value={status} onChange={(v) => { setStatus(v); setPage(0); }} options={(Object.keys(STATUSES) as Filter[]).map((k) => ({ value: k, label: STATUSES[k], count: matches(k).length }))} />
        <select aria-label="Date range" value={range} onChange={(e) => { setRange(e.target.value as Range); setPage(0); }} className="field sm:w-48">
          {Object.entries(RANGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <Card className="overflow-hidden">
        {rows.length ? (
          <table className="w-full text-left">
            <thead className="hidden border-b border-white/10 text-sm text-muted md:table-header-group">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Due</th>
                <th className="px-3 py-3 font-medium">Paid</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 text-right font-medium">Amount</th>
                <th className="w-44 px-5 py-3"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.slice(at * PAGE, at * PAGE + PAGE).map((p) => (
                <tr key={p.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 hover:bg-white/[0.03] md:table-row md:p-0">
                  <td className="md:h-[60px] md:px-5"><Link href={`/admin/members/view?id=${p.memberId}`} className="rounded font-medium hover:underline">{names.get(p.memberId)}</Link></td>
                  <td className="hidden px-3 md:table-cell">{fullDate(p.dueDate)}</td>
                  <td className="order-3 text-sm text-muted md:px-3 md:text-base">
                    {p.paidAt ? (
                      <><span className="md:text-ink">{fullDate(p.paidAt)}</span><span className="ml-2">{p.method && METHOD_LABEL[p.method]}</span></>
                    ) : (
                      <><span className="md:hidden">Due {fullDate(p.dueDate)}</span><span className="hidden md:inline">Not yet</span></>
                    )}
                  </td>
                  <td className="order-4 text-right md:px-3 md:text-left"><StatusBadge status={p.status} /></td>
                  <td className="text-right font-semibold tabular-nums md:px-3">{inr(p.amountPaise)}</td>
                  <td className="order-5 col-span-2 md:px-5 md:text-right">{isOpen(p) && <Button size="sm" variant="quiet" className="w-full md:w-auto" onClick={() => setPay(p.id)}>Mark as paid</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title={status === "OVERDUE" ? "Nothing is overdue" : "No payments to show"}>Try another status or a longer date range.</Empty>
        )}
        {pages > 1 && (
          <footer className="flex items-center justify-between border-t border-white/10 px-5 py-2.5 text-sm text-muted">
            <p>{at * PAGE + 1} to {Math.min(rows.length, (at + 1) * PAGE)} of {rows.length}</p>
            <div className="flex">
              <IconButton label="Previous page" icon={ChevronLeft} disabled={!at} onClick={() => setPage(at - 1)} />
              <IconButton label="Next page" icon={ChevronRight} disabled={at === pages - 1} onClick={() => setPage(at + 1)} />
            </div>
          </footer>
        )}
      </Card>
      <PayModal paymentId={pay} onClose={() => setPay(null)} />
    </>
  );
}

export default function Page() {
  return <Suspense><Payments /></Suspense>;
}
