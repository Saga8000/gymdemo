"use client";

import { useState, type FormEvent } from "react";
import { Button, Chips, Drawer, Field, Modal, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { METHOD_LABEL, fullDate, inr, phonePretty, toE164 } from "@/lib/format";
import { addMember, markPaid, updateMember, useDB, type MemberInput } from "@/lib/store";
import type { Member, PayMethod } from "@/lib/types";

export const DESK_METHODS: PayMethod[] = ["UPI_MANUAL", "CASH", "CARD_MANUAL", "BANK_TRANSFER"];

export function MethodPicker({ value, onChange }: { value: PayMethod; onChange: (m: PayMethod) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">How did they pay?</legend>
      <div className="grid grid-cols-2 gap-2">
        {DESK_METHODS.map((m) => (
          <label key={m} className={cx("flex h-12 cursor-pointer items-center justify-center rounded-lg border text-[15px] font-medium transition-colors focus-within:ring-2 focus-within:ring-brand", value === m ? "border-brand bg-brand/15" : "border-white/15 text-muted hover:border-white/30 hover:text-ink")}>
            <input type="radio" name="method" className="sr-only" checked={value === m} onChange={() => onChange(m)} />{METHOD_LABEL[m]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type MemberDrawerProps = { open: boolean; member?: Member | null; prefill?: { name: string; phone: string; notes: string }; onClose: () => void; onAdded?: (id: string) => void };

/** Add or edit. Mounted fresh each time it opens, so the form always starts clean. */
export const MemberDrawer = (p: MemberDrawerProps) => (p.open ? <MemberForm {...p} /> : null);

function MemberForm({ member, prefill, onClose, onAdded }: MemberDrawerProps) {
  const db = useDB()!;
  const t = TYPES[db.settings.businessType];
  const plans = db.plans.filter((p) => p.active || p.id === member?.planId);
  const [errors, setErrors] = useState<Partial<Record<"name" | "phone" | "email", string>>>({});
  const [when, setWhen] = useState<"now" | "later">("now");
  const [method, setMethod] = useState<PayMethod>("UPI_MANUAL");
  const [planId, setPlanId] = useState(member?.planId ?? plans[0]?.id ?? "");
  const plan = plans.find((p) => p.id === planId);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const phone = toE164(v("phone"));
    const taken = phone && db.members.find((m) => m.phone === phone && m.id !== member?.id);
    const errs = {
      name: v("name").length < 2 ? "Enter their full name." : undefined,
      phone: !phone ? "Enter a 10-digit mobile number." : taken ? `${taken.name} already uses this number.` : undefined,
      email: v("email") && !/^\S+@\S+\.\S+$/.test(v("email")) ? "Check the email address, or leave it empty." : undefined,
    };
    setErrors(errs);
    if (errs.name || errs.phone || errs.email || !phone) return;
    const input: MemberInput = { name: v("name"), phone, email: v("email"), planId, notes: v("notes") };
    if (member) {
      // only pass the plan when it changed, so an agreed custom fee isn't overwritten
      const { planId: next, ...rest } = input;
      updateMember(member.id, next === member.planId ? rest : input);
      toast("Changes saved");
    } else {
      const id = addMember(input, when === "now" ? method : null);
      toast(`${input.name} added`);
      onAdded?.(id);
    }
    onClose();
  };

  return (
    <Drawer
      open onClose={onClose} title={member ? `Edit ${member.name}` : `Add ${t.person.toLowerCase()}`}
      footer={<><Button variant="quiet" onClick={onClose}>Cancel</Button><Button type="submit" form="member-form">{member ? "Save changes" : `Add ${t.person.toLowerCase()}`}</Button></>}
    >
      <form id="member-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Full name" error={errors.name}>{(p) => <input {...p} name="name" defaultValue={member?.name ?? prefill?.name} maxLength={80} className="field" autoFocus />}</Field>
        <Field label="Mobile number" error={errors.phone} hint="Reminders go to this number.">{(p) => <input {...p} name="phone" type="tel" defaultValue={phonePretty(member?.phone ?? prefill?.phone ?? "")} placeholder="98765 43210" className="field" />}</Field>
        <Field label="Email (optional)" error={errors.email}>{(p) => <input {...p} name="email" type="email" defaultValue={member?.email} maxLength={120} className="field" />}</Field>
        <Field label={t.plan}>
          {(p) => <select {...p} value={planId} onChange={(e) => setPlanId(e.target.value)} className="field">{plans.map((x) => <option key={x.id} value={x.id}>{x.name}, {inr(x.amountPaise)}</option>)}</select>}
        </Field>
        <Field label="Notes (optional)">{(p) => <textarea {...p} name="notes" rows={3} maxLength={500} defaultValue={member?.notes ?? prefill?.notes} className="field" />}</Field>
        {!member && plan && (
          <div className="space-y-4 rounded-xl border border-white/10 p-4">
            <p className="font-medium">First fee: {inr(plan.amountPaise)}</p>
            <Chips label="When is it paid" value={when} onChange={setWhen} options={[{ value: "now", label: "Paid now" }, { value: "later", label: "Pay later" }]} />
            {when === "now" ? <MethodPicker value={method} onChange={setMethod} /> : <p className="text-sm text-muted">It will show as pending, due today.</p>}
          </div>
        )}
      </form>
    </Drawer>
  );
}

export const PayModal = ({ paymentId, onClose }: { paymentId: string | null; onClose: () => void }) =>
  paymentId ? <PayForm key={paymentId} paymentId={paymentId} onClose={onClose} /> : null;

function PayForm({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const db = useDB()!;
  const [method, setMethod] = useState<PayMethod>("UPI_MANUAL");
  const [note, setNote] = useState("");
  const p = db.payments.find((x) => x.id === paymentId);
  const m = db.members.find((x) => x.id === p?.memberId);
  if (!p || !m) return null;
  return (
    <Modal
      open onClose={onClose} title="Mark as paid"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { markPaid(p.id, method, note.trim()); toast(`${inr(p.amountPaise)} from ${m.name} marked as paid`); onClose(); }}>Mark as paid</Button>
        </>
      }
    >
      <p className="text-4xl font-semibold tracking-tight">{inr(p.amountPaise)}</p>
      <p className="mb-6 mt-1 text-muted">{m.name}, due {fullDate(p.dueDate)}</p>
      <div className="space-y-5">
        <MethodPicker value={method} onChange={setMethod} />
        <Field label="Note (optional)">{(f) => <input {...f} value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="UPI reference or receipt number" className="field" />}</Field>
      </div>
    </Modal>
  );
}
