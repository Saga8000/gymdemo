"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BellRing, Pencil, Trash2, Wallet } from "lucide-react";
import { Suspense, useState } from "react";
import { MemberDrawer, PayModal } from "@/components/admin/forms";
import { Button, Card, Confirm, Empty, StatusBadge, btn } from "@/components/ui";
import { Ring } from "@/components/ui/ring";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { CHANNEL_LABEL, METHOD_LABEL, dateTime, daysFromNow, fullDate, inr, phonePretty, plural } from "@/lib/format";
import { can } from "@/lib/permissions";
import { isOpen } from "@/lib/stats";
import { createDue, deleteMember, remindedToday, sendReminders, useDB, useSession } from "@/lib/store";

export default function Page() {
  return <Suspense><MemberPage /></Suspense>;
}

function MemberPage() {
  const db = useDB()!;
  const role = useSession()?.role;
  const router = useRouter();
  const id = useSearchParams().get("id") ?? "";
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const [pay, setPay] = useState<string | null>(null);
  const t = TYPES[db.settings.businessType];
  const m = db.members.find((x) => x.id === id);

  if (!m)
    return (
      <Empty title={`This ${t.person.toLowerCase()} isn't here`}>
        <p className="mb-5">They may have been deleted.</p>
        <Link href="/admin/members" className={btn("quiet")}>See all {t.people.toLowerCase()}</Link>
      </Empty>
    );

  const plan = db.plans.find((p) => p.id === m.planId);
  const pays = db.payments.filter((p) => p.memberId === id).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const rems = db.reminders.filter((r) => r.memberId === id);
  const due = pays.find(isOpen);
  const left = m.endDate ? daysFromNow(m.endDate) : 0;
  const reminded = remindedToday(db, id);
  const spent = pays.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amountPaise, 0);

  return (
    <>
      <Link href="/admin/members" className="mb-4 inline-flex items-center gap-2 rounded py-1 text-[15px] text-muted hover:text-ink"><ArrowLeft size={17} aria-hidden />{t.people}</Link>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-[1.9rem] font-semibold leading-tight tracking-tight">{m.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 text-muted"><span>{phonePretty(m.phone)}</span>{m.email && <span>{m.email}</span>}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {can(role, "members.delete") && <Button variant="ghost" onClick={() => setDel(true)}><Trash2 size={17} aria-hidden />Delete</Button>}
          <Button variant="quiet" onClick={() => setEdit(true)}><Pencil size={17} aria-hidden />Edit</Button>
          <Button onClick={() => setPay(createDue(id))}><Wallet size={17} aria-hidden />Record payment</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="flex items-center gap-5 p-5">
            <Ring size={116} stroke={10} value={left / (plan?.durationDays ?? 30)} label={`${Math.max(left, 0)} days left`}>
              <p className="text-3xl font-semibold tracking-tight">{Math.max(left, 0)}</p>
              <p className="text-sm text-muted">days left</p>
            </Ring>
            <div>
              <p className="text-lg font-semibold">{plan?.name ?? "No plan"}</p>
              <p className="text-muted">{left < 0 ? "Ended" : "Valid until"} {fullDate(m.endDate)}</p>
            </div>
          </Card>
          {due && (
            <Card className="p-5">
              <div className="flex items-center justify-between"><p className="text-2xl font-semibold tracking-tight">{inr(due.amountPaise)}</p><StatusBadge status={due.status} /></div>
              <p className="mt-1 text-muted">Due {fullDate(due.dueDate)}</p>
              <Button variant="quiet" className="mt-4 w-full" disabled={reminded} onClick={() => { sendReminders([due.id]); toast("Reminder logged as sent"); }}>
                <BellRing size={17} aria-hidden />{reminded ? "Reminded today" : "Send reminder"}
              </Button>
            </Card>
          )}
          <Card className="p-5">
            <dl className="space-y-3">
              <div className="flex justify-between gap-4"><dt className="text-muted">Joined</dt><dd>{fullDate(m.startDate)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Paid so far</dt><dd>{inr(spent)}</dd></div>
            </dl>
            {m.notes && <p className="mt-4 whitespace-pre-line break-words border-t border-white/10 pt-4 leading-relaxed">{m.notes}</p>}
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card className="overflow-hidden">
            <h2 className="px-5 pb-2 pt-4 text-lg font-semibold">{plural(pays.length, "payment")}</h2>
            <ul className="max-h-[460px] divide-y divide-white/10 overflow-y-auto">
              {pays.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{p.paidAt ? `Paid ${fullDate(p.paidAt)}` : `Due ${fullDate(p.dueDate)}`}</p>
                    <p className="truncate text-sm text-muted">{p.method ? METHOD_LABEL[p.method] : "Not paid yet"}{p.recordedBy && `, recorded by ${p.recordedBy}`}{p.note && `, ${p.note}`}</p>
                  </div>
                  <StatusBadge status={p.status} />
                  <p className="w-20 text-right font-semibold tabular-nums">{inr(p.amountPaise)}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="px-5 pb-2 pt-4 text-lg font-semibold">Reminders</h2>
            {rems.length ? (
              <ul className="divide-y divide-white/10">
                {rems.map((r) => (
                  <li key={r.id} className="px-5 py-3.5"><p className="leading-relaxed">{r.message}</p><p className="mt-1 text-sm text-muted">{CHANNEL_LABEL[r.channel]}, {dateTime(r.createdAt)}</p></li>
                ))}
              </ul>
            ) : <p className="px-5 pb-5 text-muted">None sent yet.</p>}
          </Card>
        </div>
      </div>

      <MemberDrawer open={edit} member={m} onClose={() => setEdit(false)} />
      <PayModal paymentId={pay} onClose={() => setPay(null)} />
      <Confirm
        open={del} onClose={() => setDel(false)} title={`Delete ${m.name}?`} action={`Delete ${t.person.toLowerCase()}`}
        body="This removes their details, payments and reminders for good."
        onConfirm={() => { deleteMember(id); toast(`${m.name} deleted`); router.push("/admin/members"); }}
      />
    </>
  );
}
