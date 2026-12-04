"use client";

// Phase 0 data layer: one in-browser store, saved to localStorage and synced
// across tabs, so the site, the admin panel and the member portal share data.
// Phase 1 replaces each action below with a call to the matching API route.

import { useSyncExternalStore } from "react";
import { DAY, fullDate, inr, startOfDay } from "./format";
import { DB_VERSION, DEMO_MEMBER_ID, seed } from "./seed";
import type { Channel, DB, Enquiry, Member, PayMethod, Plan, Role, Session, Settings, User } from "./types";

const KEY = "bizos.demo";
const SESSION_KEY = "bizos.session";

let db: DB | null = null;
let session: Session | null = null;
let booted = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const parse = (raw: string | null): DB | null => {
  try {
    const d = raw ? (JSON.parse(raw) as DB) : null;
    return d?.version === DB_VERSION ? d : null;
  } catch {
    return null;
  }
};

/** What the daily cron will do in Phase 5: unpaid and past due becomes overdue */
const markOverdue = (d: DB): DB => {
  const today = startOfDay(new Date()).getTime();
  return {
    ...d,
    payments: d.payments.map((p) =>
      p.status === "PENDING" && startOfDay(p.dueDate).getTime() < today ? { ...p, status: "OVERDUE" } : p,
    ),
  };
};

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* private mode or full: the demo still works for this tab */
  }
}

function boot() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    /* storage blocked */
  }
  db = markOverdue(parse(raw) ?? seed());
  save();
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    const next = parse(e.newValue);
    if (next) {
      db = next;
      emit();
    }
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** null while the server renders and during hydration: show a skeleton */
export const useDB = () => useSyncExternalStore(subscribe, () => (boot(), db), () => null);
/** undefined until we know; null when signed out */
export const useSession = () =>
  useSyncExternalStore<Session | null | undefined>(subscribe, () => (boot(), session), () => undefined);

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const nowIso = () => new Date().toISOString();

function update(fn: (d: DB) => DB, log?: { action: string; target: string }) {
  boot();
  if (!db) return;
  db = fn(db);
  if (log)
    db = {
      ...db,
      audit: [{ id: uid("log"), actor: session?.name ?? "Website", ...log, createdAt: nowIso() }, ...db.audit].slice(0, 100),
    };
  save();
  emit();
}

/* Session */

export function signIn(role: Role) {
  boot();
  if (!db) return;
  if (role === "MEMBER") {
    const m = db.members.find((x) => x.id === DEMO_MEMBER_ID) ?? db.members.find((x) => x.active);
    if (!m) return;
    session = { role, name: m.name, userId: m.id, memberId: m.id };
  } else {
    const u = db.users.find((x) => x.role === role && x.active);
    if (!u) return;
    session = { role, name: u.name, userId: u.id };
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  emit();
}
export function signOut() {
  session = null;
  sessionStorage.removeItem(SESSION_KEY);
  emit();
}

/* Members */

export interface MemberInput {
  name: string;
  phone: string;
  email: string;
  planId: string;
  notes: string;
}

/** Adds the member and their first fee. Pass a method when the fee is collected on the spot. */
export function addMember(input: MemberInput, paidWith: PayMethod | null) {
  const id = uid("m");
  update((d) => {
    const plan = d.plans.find((p) => p.id === input.planId)!;
    const now = nowIso();
    const member: Member = {
      ...input, id, startDate: now, active: true, createdAt: now,
      endDate: paidWith ? new Date(Date.now() + plan.durationDays * DAY).toISOString() : now,
    };
    return {
      ...d,
      members: [member, ...d.members],
      payments: [
        {
          id: uid("pay"), memberId: id, amountPaise: plan.amountPaise, status: paidWith ? "PAID" : "PENDING", method: paidWith,
          dueDate: now, paidAt: paidWith ? now : null, recordedBy: session?.name ?? null, note: "",
        },
        ...d.payments,
      ],
    };
  }, { action: "Added member", target: input.name });
  return id;
}
export const updateMember = (id: string, patch: Partial<Member>) =>
  update((d) => ({
    ...d,
    members: d.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    // an unpaid fee follows the member onto their new plan
    payments: patch.planId
      ? d.payments.map((p) =>
          p.memberId === id && (p.status === "PENDING" || p.status === "OVERDUE")
            ? { ...p, amountPaise: d.plans.find((x) => x.id === patch.planId)?.amountPaise ?? p.amountPaise }
            : p,
        )
      : d.payments,
  }), { action: "Edited member", target: patch.name ?? db?.members.find((m) => m.id === id)?.name ?? "" });

export const deleteMember = (id: string) =>
  update((d) => ({
    ...d,
    members: d.members.filter((m) => m.id !== id),
    payments: d.payments.filter((p) => p.memberId !== id),
    reminders: d.reminders.filter((r) => r.memberId !== id),
  }), { action: "Deleted member", target: db?.members.find((m) => m.id === id)?.name ?? "" });

/* Payments */

/** Marks one fee paid and extends the membership. Safe to call twice. */
export function markPaid(paymentId: string, method: PayMethod, note = "") {
  const p = db?.payments.find((x) => x.id === paymentId);
  const m = db?.members.find((x) => x.id === p?.memberId);
  if (!p || !m || p.status === "PAID") return;
  update((d) => {
    const days = d.plans.find((x) => x.id === m.planId)?.durationDays ?? 30;
    const from = Math.max(Date.now(), m.endDate ? new Date(m.endDate).getTime() : 0);
    return {
      ...d,
      payments: d.payments.map((x) =>
        x.id === paymentId ? { ...x, status: "PAID", method, note, paidAt: nowIso(), recordedBy: session?.name ?? null } : x,
      ),
      members: d.members.map((x) => (x.id === m.id ? { ...x, active: true, endDate: new Date(from + days * DAY).toISOString() } : x)),
    };
  }, { action: `Recorded ${inr(p.amountPaise)} payment`, target: m.name });
}

/** Creates the next fee for someone with nothing outstanding, so it can be collected early */
export function createDue(memberId: string): string | null {
  const m = db?.members.find((x) => x.id === memberId);
  const plan = db?.plans.find((p) => p.id === m?.planId);
  if (!m || !plan) return null;
  const open = db!.payments.find((p) => p.memberId === memberId && (p.status === "PENDING" || p.status === "OVERDUE"));
  if (open) return open.id;
  const id = uid("pay");
  const due = m.endDate && new Date(m.endDate).getTime() > Date.now() ? m.endDate : nowIso();
  update((d) => ({
    ...d,
    payments: [{ id, memberId, amountPaise: plan.amountPaise, status: "PENDING", method: null, dueDate: due, paidAt: null, recordedBy: null, note: "" }, ...d.payments],
  }));
  return id;
}

/* Reminders */

export function renderReminder(template: string, v: { name: string; gym: string; amountPaise: number; dueDate: string }) {
  const values: Record<string, string> = {
    name: v.name.split(" ")[0], gym: v.gym, amount: inr(v.amountPaise), date: fullDate(v.dueDate), link: "powergym.example/pay",
  };
  return template.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all);
}
export const remindedToday = (d: DB, memberId: string) =>
  d.reminders.some((r) => r.memberId === memberId && startOfDay(r.createdAt).getTime() === startOfDay(new Date()).getTime());

/** One reminder per member per day, as in the blueprint. Returns how many were logged. */
export function sendReminders(paymentIds: string[], channel: Channel = "WHATSAPP") {
  let sent = 0;
  update((d) => {
    const rows = [...d.reminders];
    const seen = new Set<string>();
    for (const id of paymentIds) {
      const p = d.payments.find((x) => x.id === id);
      const m = d.members.find((x) => x.id === p?.memberId);
      if (!p || !m || seen.has(m.id) || remindedToday(d, m.id)) continue;
      seen.add(m.id);
      rows.unshift({
        id: uid("rem"), memberId: m.id, channel, status: "SENT", createdAt: nowIso(),
        message: renderReminder(d.settings.reminderTemplate, { name: m.name, gym: d.settings.name, amountPaise: p.amountPaise, dueDate: p.dueDate }),
      });
      sent++;
    }
    return { ...d, reminders: rows };
  });
  return sent;
}

/* Plans, users, settings, enquiries */

export const savePlan = (plan: Omit<Plan, "id"> & { id?: string }) =>
  update((d) => ({
    ...d,
    plans: plan.id ? d.plans.map((p) => (p.id === plan.id ? { ...p, ...plan, id: p.id } : p)) : [...d.plans, { ...plan, id: uid("p") }],
  }), { action: plan.id ? "Edited plan" : "Added plan", target: plan.name });

export const addUser = (u: Pick<User, "name" | "email" | "role">) =>
  update((d) => ({ ...d, users: [...d.users, { ...u, id: uid("u"), active: true, createdAt: nowIso() }] }), { action: `Gave ${u.role.toLowerCase()} access`, target: u.name });
export const updateUser = (id: string, patch: Partial<User>) =>
  update((d) => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }), {
    action: patch.active === false ? "Removed access" : patch.active ? "Restored access" : "Changed role",
    target: db?.users.find((u) => u.id === id)?.name ?? "",
  });

export const updateSettings = (patch: Partial<Settings>) =>
  update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

export const addEnquiry = (e: Pick<Enquiry, "name" | "phone" | "interest">) =>
  update((d) => ({ ...d, enquiries: [{ ...e, id: uid("e"), createdAt: nowIso(), handled: false }, ...d.enquiries] }));
export const handleEnquiry = (id: string) =>
  update((d) => ({ ...d, enquiries: d.enquiries.map((e) => (e.id === id ? { ...e, handled: true } : e)) }));

export function resetDemo() {
  db = seed();
  save();
  emit();
}
