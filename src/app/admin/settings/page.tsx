"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHead } from "@/components/admin/Shell";
import { Button, Card, Confirm, Field, btn, cx } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { TYPES } from "@/config/business-types";
import { phonePretty, toE164 } from "@/lib/format";
import { resetDemo, updateSettings, useDB } from "@/lib/store";
import type { BusinessType } from "@/lib/types";

const COLORS = [["#ff5a1f", "Orange"], ["#e5484d", "Red"], ["#f5b700", "Yellow"], ["#2fbf71", "Green"], ["#3b8eff", "Blue"], ["#a97bff", "Violet"]];

export default function SettingsPage() {
  const db = useDB()!;
  const s = db.settings;
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [reset, setReset] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const phone = toE164(String(f.get("phone")));
    const errs = { name: name ? undefined : "Enter the business name.", phone: phone ? undefined : "Enter a 10-digit phone number." };
    setErrors(errs);
    if (errs.name || !phone) return;
    updateSettings({ name, phone, businessType: String(f.get("type")) as BusinessType });
    toast("Settings saved");
  };

  return (
    <>
      <PageHead title="Settings" text="Changes show on your website and in the member portal straight away."><Link href="/" className={btn("quiet")}>View website</Link></PageHead>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-5 text-lg font-semibold">Business</h2>
          <form key={s.name + s.phone + s.businessType} onSubmit={submit} noValidate className="space-y-5">
            <Field label="Name" error={errors.name}>{(p) => <input {...p} name="name" defaultValue={s.name} maxLength={24} className="field" />}</Field>
            <Field label="Phone" error={errors.phone}>{(p) => <input {...p} name="phone" type="tel" defaultValue={phonePretty(s.phone)} className="field" />}</Field>
            <Field label="Type of business" hint="Changes the wording in this panel, such as members, students or patients.">
              {(p) => <select {...p} name="type" defaultValue={s.businessType} className="field">{(Object.keys(TYPES) as BusinessType[]).map((k) => <option key={k} value={k}>{TYPES[k].label}</option>)}</select>}
            </Field>
            <Button type="submit">Save settings</Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">Brand colour</h2>
            <p className="mt-1 text-muted">Used for buttons, charts and the plates on your website.</p>
            <div role="group" aria-label="Brand colour" className="mt-5 flex flex-wrap items-center gap-3">
              {COLORS.map(([hex, name]) => {
                const on = s.brandColor.toLowerCase() === hex;
                return (
                  <button key={hex} type="button" aria-label={name} aria-pressed={on} title={name} onClick={() => updateSettings({ brandColor: hex })} style={{ background: hex }} className={cx("grid size-12 place-items-center rounded-full text-bg transition-transform hover:scale-105", on && "ring-2 ring-ink ring-offset-4 ring-offset-bg")}>
                    {on && <Check size={20} strokeWidth={3} aria-hidden />}
                  </button>
                );
              })}
              <label className="ml-1 flex h-12 cursor-pointer items-center gap-3 rounded-full border border-white/15 pl-2 pr-5 text-[15px] focus-within:ring-2 focus-within:ring-brand hover:border-white/30">
                <input type="color" value={s.brandColor} onChange={(e) => updateSettings({ brandColor: e.target.value })} className="size-8 cursor-pointer rounded-full border-0 bg-transparent p-0" />Pick another
              </label>
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="text-lg font-semibold">Demo data</h2>
            <p className="mb-5 mt-1 max-w-[52ch] leading-relaxed text-muted">Everything is saved in this browser only. Reset it before showing the demo to someone new.</p>
            <Button variant="danger" onClick={() => setReset(true)}>Reset demo data</Button>
          </Card>
        </div>
      </div>
      <Confirm open={reset} onClose={() => setReset(false)} title="Reset demo data?" action="Reset demo data" body="Members, payments, plans and settings go back to how they started. Anything you've added is lost." onConfirm={() => { resetDemo(); toast("Demo data reset"); }} />
    </>
  );
}
