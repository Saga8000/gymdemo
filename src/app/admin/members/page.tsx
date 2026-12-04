"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Pencil, Search, Trash2, UserPlus, Wallet } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { MemberDrawer, PayModal } from "@/components/admin/forms";
import { PageHead } from "@/components/admin/Shell";
import { Avatar, Button, Card, Chips, Confirm, Empty, IconButton, StatusBadge } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { exportExcel } from "@/lib/excel";
import { daysFromNow, fullDate, phonePretty, plural, relativeDay } from "@/lib/format";
import { can } from "@/lib/permissions";
import { isOpen } from "@/lib/stats";
import { createDue, deleteMember, useDB, useSession } from "@/lib/store";
import type { Member, PayStatus } from "@/lib/types";

const PAGE = 10;
type Show = "all" | "active" | "overdue" | "expiring" | "new" | "inactive";
const LABEL: Record<Show, string> = { all: "All", active: "Active", overdue: "Overdue", expiring: "Ending soon", new: "New this month", inactive: "Left" };

function Members() {
  const db = useDB()!;
  const role = useSession()?.role;
  const params = useSearchParams();
  const t = TYPES[db.settings.businessType];
  const asked = params.get("show") as Show | null;
  const [q, setQ] = useState("");
  const [show, setShow] = useState<Show>(asked && asked in LABEL ? asked : "all");
  const [page, setPage] = useState(0);
  const [edit, setEdit] = useState<Member | "new" | null>(null);
  const [del, setDel] = useState<Member | null>(null);
  const [pay, setPay] = useState<string | null>(null);

  const status = useMemo(() => {
    const map = new Map<string, PayStatus>();
    for (const p of db.payments) if (isOpen(p) && map.get(p.memberId) !== "OVERDUE") map.set(p.memberId, p.status);
    return map;
  }, [db.payments]);

  const now = new Date();
  const test: Record<Show, (m: Member) => boolean> = {
    all: () => true,
    active: (m) => m.active,
    overdue: (m) => status.get(m.id) === "OVERDUE",
    expiring: (m) => m.active && !!m.endDate && daysFromNow(m.endDate) >= 0 && daysFromNow(m.endDate) <= 7,
    new: (m) => new Date(m.startDate) >= new Date(now.getFullYear(), now.getMonth(), 1),
    inactive: (m) => !m.active,
  };
  const s = q.trim().toLowerCase();
  const digits = s.replace(/\D/g, "");
  const rows = db.members
    .filter((m) => test[show](m) && (!s || m.name.toLowerCase().includes(s) || m.email.toLowerCase().includes(s) || (digits.length > 2 && m.phone.includes(digits))))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);
  const planName = (m: Member) => db.plans.find((p) => p.id === m.planId)?.name ?? "No plan";

  return (
    <>
      <PageHead title={t.people} text={`${db.members.filter((m) => m.active).length} active, ${db.members.length} in total`}>
        {can(role, "export") && (
          <Button variant="quiet" onClick={() => exportExcel(db, "members", new Set(rows.map((m) => m.id))).then(() => toast(`${plural(rows.length, t.person.toLowerCase())} exported`))}>
            <Download size={17} aria-hidden />Export to Excel
          </Button>
        )}
        <Button onClick={() => setEdit("new")}><UserPlus size={17} aria-hidden />Add {t.person.toLowerCase()}</Button>
      </PageHead>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Chips
          label="Filter" value={show} onChange={(v) => { setShow(v); setPage(0); }}
          options={(Object.keys(LABEL) as Show[]).map((k) => ({ value: k, label: LABEL[k], count: db.members.filter(test[k]).length }))}
        />
        <div className="relative xl:w-72">
          <Search size={17} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input type="search" aria-label={`Filter ${t.people.toLowerCase()}`} placeholder="Name, phone or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="field pl-10" />
        </div>
      </div>

      <Card className="overflow-hidden">
        {rows.length ? (
          <table className="w-full text-left">
            <thead className="hidden border-b border-white/10 text-sm text-muted md:table-header-group">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">{t.plan}</th>
                <th className="px-3 py-3 font-medium">Valid until</th>
                <th className="px-3 py-3 font-medium">Fees</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.slice(at * PAGE, at * PAGE + PAGE).map((m) => (
                <tr key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 px-4 py-3 transition-colors hover:bg-white/[0.03] md:table-row md:p-0">
                  <td className="min-w-0 md:px-5 md:py-3">
                    <Link href={`/admin/members/view?id=${m.id}`} className="flex items-center gap-3 rounded">
                      <Avatar name={m.name} />
                      <span className="min-w-0"><span className="block truncate font-medium">{m.name}</span><span className="block text-sm text-muted">{phonePretty(m.phone)}</span></span>
                    </Link>
                  </td>
                  <td className="hidden px-3 md:table-cell">{planName(m)}</td>
                  <td className="hidden px-3 md:table-cell">
                    <span className="block">{fullDate(m.endDate)}</span>
                    {m.active && m.endDate && Math.abs(daysFromNow(m.endDate)) <= 14 && <span className="text-sm text-muted">{relativeDay(m.endDate)}</span>}
                  </td>
                  <td className="text-right md:px-3 md:text-left">
                    {m.active ? <StatusBadge status={status.get(m.id) ?? "PAID"} /> : <span className="rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-medium text-muted">Left</span>}
                  </td>
                  <td className="col-span-2 md:px-5">
                    <div className="mt-1 flex items-center justify-end md:mt-0">
                      <span className="mr-auto pl-12 text-sm text-muted md:hidden">{planName(m)}, until {fullDate(m.endDate)}</span>
                      <IconButton label={`Record a payment from ${m.name}`} icon={Wallet} onClick={() => setPay(createDue(m.id))} />
                      <IconButton label={`Edit ${m.name}`} icon={Pencil} onClick={() => setEdit(m)} />
                      {can(role, "members.delete") && <IconButton label={`Delete ${m.name}`} icon={Trash2} onClick={() => setDel(m)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title={s ? `No one matches “${q.trim()}”` : "No one here"}>
            <button type="button" className="font-medium text-ink underline underline-offset-4" onClick={() => { setQ(""); setShow("all"); }}>Show all {t.people.toLowerCase()}</button>
          </Empty>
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

      <MemberDrawer open={!!edit} member={edit === "new" ? null : edit} onClose={() => setEdit(null)} onAdded={() => { setShow("all"); setQ(""); setPage(0); }} />
      <PayModal paymentId={pay} onClose={() => setPay(null)} />
      <Confirm
        open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.name}?`} action={`Delete ${t.person.toLowerCase()}`}
        body="This removes their details, payments and reminders for good."
        onConfirm={() => { if (del) { deleteMember(del.id); toast(`${del.name} deleted`); } }}
      />
    </>
  );
}

export default function Page() {
  return <Suspense><Members /></Suspense>;
}
