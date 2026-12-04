"use client";

import { useRouter } from "next/navigation";
import { Building2, Check, CreditCard, LogOut, Smartphone, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand";
import { Button, Card, Modal, Skeleton, StatusBadge, cx } from "@/components/ui";
import { LiftButton } from "@/components/ui/lift";
import { Ring } from "@/components/ui/ring";
import { METHOD_LABEL, daysFromNow, fullDate, inr, phonePretty, plural } from "@/lib/format";
import { isOpen } from "@/lib/stats";
import { createDue, markPaid, signOut, useDB, useSession } from "@/lib/store";

const WAYS: { id: string; label: string; text: string; icon: LucideIcon }[] = [
  { id: "UPI", label: "UPI", text: "Any UPI app", icon: Smartphone },
  { id: "Card", label: "Card", text: "Debit or credit", icon: CreditCard },
  { id: "Net banking", label: "Net banking", text: "All major banks", icon: Building2 },
];

/** Stands in for Razorpay Checkout until Phase 3. Asks for no card or bank details. */
function Checkout({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const db = useDB()!;
  const [way, setWay] = useState("UPI");
  const [step, setStep] = useState<"choose" | "paying" | "done">("choose");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const p = db.payments.find((x) => x.id === paymentId);
  const m = db.members.find((x) => x.id === p?.memberId);
  if (!p || !m) return null;
  const pay = () => {
    setStep("paying");
    timer.current = setTimeout(() => {
      markPaid(paymentId, "RAZORPAY", `Paid in the portal with ${way}`);
      setStep("done");
    }, 1400);
  };

  return (
    <Modal open onClose={() => step !== "paying" && onClose()} title={step === "done" ? "Payment received" : "Pay your fee"}>
      {step === "done" ? (
        <div className="py-3 text-center" role="status">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-good text-bg"><Check size={40} strokeWidth={3} aria-hidden /></span>
          <p className="mt-6 text-4xl font-semibold tracking-tight">{inr(p.amountPaise)}</p>
          <p className="mt-2 text-lg text-muted">You&rsquo;re covered until {fullDate(m.endDate)}.</p>
          <LiftButton className="mt-8 w-full" onClick={onClose}>Done</LiftButton>
        </div>
      ) : (
        <>
          <p className="text-4xl font-semibold tracking-tight">{inr(p.amountPaise)}</p>
          <p className="mt-1 text-muted">{db.settings.name}, due {fullDate(p.dueDate)}</p>
          <fieldset disabled={step === "paying"} className="mt-6 space-y-2">
            <legend className="mb-2 text-sm font-medium">Pay with</legend>
            {WAYS.map((w) => (
              <label key={w.id} className={cx("flex h-16 cursor-pointer items-center gap-4 rounded-xl border px-4 transition-colors focus-within:ring-2 focus-within:ring-brand", way === w.id ? "border-brand bg-brand/10" : "border-white/15 hover:border-white/30")}>
                <input type="radio" name="way" className="sr-only" checked={way === w.id} onChange={() => setWay(w.id)} />
                <w.icon aria-hidden className={way === w.id ? "text-brand" : "text-muted"} />
                <span><span className="block font-medium leading-tight">{w.label}</span><span className="text-sm text-muted">{w.text}</span></span>
                {way === w.id && <Check size={18} aria-hidden className="ml-auto text-brand" />}
              </label>
            ))}
          </fieldset>
          <LiftButton className="mt-6 w-full" disabled={step === "paying"} onClick={pay}>{step === "paying" ? "Paying…" : `Pay ${inr(p.amountPaise)}`}</LiftButton>
          <p className="mt-4 text-center text-sm text-muted">Demo checkout. No money moves.</p>
        </>
      )}
    </Modal>
  );
}

export default function Portal() {
  const db = useDB();
  const session = useSession();
  const router = useRouter();
  const [paying, setPaying] = useState<string | null>(null);
  useEffect(() => {
    if (session === null) router.replace("/login");
    else if (session && session.role !== "MEMBER") router.replace("/admin");
  }, [session, router]);

  const m = db?.members.find((x) => x.id === session?.memberId);
  const plan = db?.plans.find((p) => p.id === m?.planId);
  const pays = (db?.payments ?? []).filter((p) => p.memberId === m?.id).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const due = pays.find(isOpen);
  const left = m?.endDate ? daysFromNow(m.endDate) : 0;
  const paid = pays.filter((p) => p.status === "PAID");
  const total = plan?.durationDays ?? 30;

  return (
    <div className="min-h-[100dvh]">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-[68px] max-w-[760px] items-center justify-between px-5"><Wordmark /><Button variant="ghost" className="-mr-3" onClick={() => signOut()}><LogOut size={17} aria-hidden />Sign out</Button></div>
      </header>
      <main className="mx-auto max-w-[760px] px-5 py-8 sm:py-12">
        {!db || !session ? (
          <div aria-busy="true" aria-label="Loading"><Skeleton className="h-10 w-56" /><Skeleton className="mt-8 h-80 rounded-2xl" /><Skeleton className="mt-4 h-60 rounded-2xl" /></div>
        ) : !m ? (
          <div className="py-20 text-center"><h1 className="text-2xl font-semibold">This membership was deleted</h1><p className="mt-2 text-muted">Call the front desk on {phonePretty(db.settings.phone)}.</p></div>
        ) : (
          <>
            <h1 className="display text-4xl sm:text-5xl">Hi, {m.name.split(" ")[0]}</h1>
            <Card className="mt-7 p-6 sm:p-9">
              <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
                <Ring size={196} stroke={14} value={left / total} color={left <= 0 ? "#ff6b66" : undefined} label={left >= 0 ? `${plural(left, "day")} left` : "Membership ended"}>
                  <p className="text-6xl font-semibold tracking-[-0.04em]">{Math.max(left, 0)}</p>
                  <p className="text-muted">{left === 1 ? "day left" : "days left"}</p>
                </Ring>
                <div className="w-full flex-1 text-center sm:text-left">
                  <p className="text-2xl font-semibold tracking-tight">{plan?.name ?? "No plan"}</p>
                  <p className="mt-1 text-lg text-muted">{left < 0 ? "Ended" : "Valid until"} {fullDate(m.endDate)}</p>
                  {due ? (
                    <>
                      <div className="mt-4"><StatusBadge status={due.status}>{due.status === "OVERDUE" ? `Overdue since ${fullDate(due.dueDate)}` : `Due ${fullDate(due.dueDate)}`}</StatusBadge></div>
                      <LiftButton className="mt-6 w-full" onClick={() => setPaying(due.id)}>Pay {inr(due.amountPaise)} now</LiftButton>
                    </>
                  ) : (
                    <>
                      <div className="mt-4"><StatusBadge status="PAID">Nothing to pay</StatusBadge></div>
                      {plan && <Button size="lg" variant="quiet" className="mt-6 w-full" onClick={() => setPaying(createDue(m.id))}>Pay the next fee early</Button>}
                    </>
                  )}
                </div>
              </div>
            </Card>

            <Card className="mt-4 overflow-hidden">
              <h2 className="px-6 pb-2 pt-5 text-lg font-semibold">Payment history</h2>
              {paid.length ? (
                <ul className="divide-y divide-white/10">
                  {paid.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-4 px-6 py-4"><div><p className="font-medium">{fullDate(p.paidAt)}</p><p className="text-sm text-muted">{p.method && METHOD_LABEL[p.method]}</p></div><p className="text-lg font-semibold tabular-nums">{inr(p.amountPaise)}</p></li>
                  ))}
                </ul>
              ) : <p className="px-6 pb-6 text-muted">Your payments will be listed here.</p>}
            </Card>
            <p className="mt-6 text-center text-muted">Something wrong? Call the front desk on {phonePretty(db.settings.phone)}.</p>
          </>
        )}
      </main>
      {paying && <Checkout paymentId={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
