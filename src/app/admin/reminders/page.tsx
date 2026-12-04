"use client";

import Link from "next/link";
import { BellRing } from "lucide-react";
import { useRef, useState } from "react";
import { PageHead } from "@/components/admin/Shell";
import { Button, Card, Chips, Empty, StatusBadge } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { CHANNEL_LABEL, dateTime, inr, plural, relativeDay } from "@/lib/format";
import { can } from "@/lib/permissions";
import { DEFAULT_TEMPLATE } from "@/lib/seed";
import { dashboard } from "@/lib/stats";
import { remindedToday, renderReminder, sendReminders, updateSettings, useDB, useSession } from "@/lib/store";
import type { Channel } from "@/lib/types";

const FIELDS = ["name", "gym", "amount", "date", "link"];

export default function Reminders() {
  const db = useDB()!;
  const editable = can(useSession()?.role, "settings.edit");
  const [channel, setChannel] = useState<Channel>("WHATSAPP");
  const [draft, setDraft] = useState(db.settings.reminderTemplate);
  const box = useRef<HTMLTextAreaElement>(null);
  const due = dashboard(db).dueThisWeek;
  const waiting = due.filter((p) => !remindedToday(db, p.memberId));
  const who = (id?: string) => db.members.find((m) => m.id === id)?.name ?? "";
  const sample = due[0];
  const preview = renderReminder(draft, {
    name: who(sample?.memberId) || "Aarav",
    gym: db.settings.name,
    amountPaise: sample?.amountPaise ?? 150000,
    dueDate: sample?.dueDate ?? new Date().toISOString(),
  });
  const insert = (f: string) => {
    const el = box.current;
    if (!el) return;
    setDraft(draft.slice(0, el.selectionStart) + `{${f}}` + draft.slice(el.selectionEnd));
    el.focus();
  };

  return (
    <>
      <PageHead title="Reminders" text="Each person gets one a day at most.">
        <Button disabled={!waiting.length} onClick={() => toast(`${plural(sendReminders(waiting.map((p) => p.id), channel), "reminder")} logged as sent`)}>
          <BellRing size={17} aria-hidden />{waiting.length ? `Remind all ${waiting.length}` : "All reminded today"}
        </Button>
      </PageHead>
      <p className="mb-4 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-[15px] text-muted">Demo mode: messages are logged here but not delivered. Real sending needs a WhatsApp or SMS account.</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-lg font-semibold">Waiting for a reminder</h2>
            <Chips label="Send by" value={channel} onChange={setChannel} options={[{ value: "WHATSAPP", label: "WhatsApp" }, { value: "SMS", label: "SMS" }]} />
          </div>
          {waiting.length ? (
            <ul className="max-h-[420px] divide-y divide-white/10 overflow-y-auto border-t border-white/10">
              {waiting.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <Link href={`/admin/members/view?id=${p.memberId}`} className="min-w-0 flex-1 rounded font-medium hover:underline">
                    <span className="block truncate">{who(p.memberId)}</span>
                    <span className="text-sm font-normal text-muted">{inr(p.amountPaise)}, {relativeDay(p.dueDate).toLowerCase()}</span>
                  </Link>
                  <span className="hidden sm:block"><StatusBadge status={p.status} /></span>
                  <Button size="sm" variant="quiet" onClick={() => { sendReminders([p.id], channel); toast(`Reminder to ${who(p.memberId)} logged as sent`); }}>Send reminder</Button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No one is waiting">New names appear here a week before their fee is due.</Empty>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold"><label htmlFor="tpl">Message</label></h2>
          <textarea id="tpl" ref={box} rows={4} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} disabled={!editable} className="field mt-3 disabled:opacity-60" />
          {editable && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {FIELDS.map((f) => <button key={f} type="button" onClick={() => insert(f)} aria-label={`Insert ${f}`} className="h-9 rounded-lg bg-white/[0.07] px-3 text-sm hover:bg-white/15">{`{${f}}`}</button>)}
            </div>
          )}
          <p className="mb-2 mt-6 text-sm text-muted">Preview</p>
          <p className="max-w-sm whitespace-pre-line break-words rounded-2xl rounded-tl-sm bg-[#1f3b2f] p-4 leading-relaxed">{preview}</p>
          {editable && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button disabled={!draft.trim() || draft === db.settings.reminderTemplate} onClick={() => { updateSettings({ reminderTemplate: draft.trim() }); setDraft(draft.trim()); toast("Message saved"); }}>Save message</Button>
              <Button variant="ghost" disabled={draft === DEFAULT_TEMPLATE} onClick={() => setDraft(DEFAULT_TEMPLATE)}>Use the original</Button>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <h2 className="px-5 py-4 text-lg font-semibold">Sent</h2>
          <ul className="max-h-[460px] divide-y divide-white/10 overflow-y-auto border-t border-white/10">
            {db.reminders.slice(0, 40).map((r) => (
              <li key={r.id} className="gap-6 px-5 py-3.5 md:flex">
                <p className="w-44 shrink-0 font-medium">{who(r.memberId)}</p>
                <p className="flex-1 text-muted">{r.message}</p>
                <p className="mt-1 shrink-0 text-sm text-muted md:mt-0">{CHANNEL_LABEL[r.channel]}, {dateTime(r.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
