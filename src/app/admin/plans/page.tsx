"use client";

import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHead } from "@/components/admin/Shell";
import { Button, Card, Drawer, Field, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { inr, plural } from "@/lib/format";
import { savePlan, useDB } from "@/lib/store";
import type { Plan } from "@/lib/types";

function PlanForm({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const [errors, setErrors] = useState<{ name?: string; price?: string; days?: string }>({});
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const price = Number(f.get("price"));
    const days = Number(f.get("days"));
    const errs = {
      name: name ? undefined : "Give the plan a name.",
      price: price > 0 && price <= 1_000_000 ? undefined : "Enter a price in rupees.",
      days: Number.isInteger(days) && days > 0 && days <= 1095 ? undefined : "Enter a whole number of days, up to 1095.",
    };
    setErrors(errs);
    if (errs.name || errs.price || errs.days) return;
    // money is stored in paise, never as a decimal
    savePlan({ id: plan?.id, name, amountPaise: Math.round(price * 100), durationDays: days, active: plan?.active ?? true });
    toast(plan ? "Plan saved" : "Plan added");
    onClose();
  };
  return (
    <Drawer open onClose={onClose} title={plan ? `Edit ${plan.name}` : "Add plan"} footer={<><Button variant="quiet" onClick={onClose}>Cancel</Button><Button type="submit" form="plan-form">{plan ? "Save plan" : "Add plan"}</Button></>}>
      <form id="plan-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Name" error={errors.name}>{(p) => <input {...p} name="name" defaultValue={plan?.name} maxLength={40} className="field" autoFocus />}</Field>
        <Field label="Price in rupees" error={errors.price} hint="Applies to new fees. Fees already raised keep their amount.">{(p) => <input {...p} name="price" type="number" min={1} inputMode="numeric" defaultValue={plan ? plan.amountPaise / 100 : undefined} className="field" />}</Field>
        <Field label="Length in days" error={errors.days}>{(p) => <input {...p} name="days" type="number" min={1} inputMode="numeric" defaultValue={plan?.durationDays ?? 30} className="field" />}</Field>
      </form>
    </Drawer>
  );
}

export default function Plans() {
  const db = useDB()!;
  const t = TYPES[db.settings.businessType];
  const [edit, setEdit] = useState<Plan | "new" | null>(null);
  const live = db.plans.filter((p) => p.active).length;
  return (
    <>
      <PageHead title="Plans" text="Prices here are the prices on your website."><Button onClick={() => setEdit("new")}><Plus size={17} aria-hidden />Add plan</Button></PageHead>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {db.plans.map((p) => {
          const n = db.members.filter((m) => m.active && m.planId === p.id).length;
          return (
            <Card key={p.id} className={cx("flex flex-col p-6", !p.active && "opacity-60")}>
              <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{p.name}</h2>{!p.active && <span className="text-sm text-muted">Hidden</span>}</div>
              <p className="mt-4 text-4xl font-semibold tracking-tight">{inr(p.amountPaise)}</p>
              <p className="mt-1 text-muted">for {plural(p.durationDays, "day")}</p>
              <p className="mb-6 mt-5">{n} active {(n === 1 ? t.person : t.people).toLowerCase()}</p>
              <div className="mt-auto flex gap-2.5">
                <Button variant="quiet" className="flex-1" onClick={() => setEdit(p)}>Edit</Button>
                <Button
                  variant="ghost" className="flex-1 border border-white/15" disabled={p.active && live === 1} title={p.active && live === 1 ? "Keep at least one plan on sale" : undefined}
                  onClick={() => { savePlan({ ...p, active: !p.active }); toast(p.active ? `${p.name} hidden from your website` : `${p.name} is back on your website`); }}
                >
                  {p.active ? "Hide" : "Show"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {edit && <PlanForm plan={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
