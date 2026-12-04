import { DAY, startOfDay } from "./format";
import type { DB, Member, Payment, PayMethod, Plan, Reminder } from "./types";

export const DB_VERSION = 1;
export const DEMO_MEMBER_ID = "m_demo";

export const DEFAULT_PLANS: Plan[] = [
  { id: "p_month", name: "Monthly", amountPaise: 150000, durationDays: 30, active: true },
  { id: "p_quarter", name: "Quarterly", amountPaise: 400000, durationDays: 90, active: true },
  { id: "p_year", name: "Yearly", amountPaise: 1400000, durationDays: 365, active: true },
];

export const DEFAULT_TEMPLATE =
  "Hi {name}, your {gym} membership fee of {amount} is due on {date}. Pay here: {link}";

const FIRST = "Aditi Arjun Bhavna Chirag Deepa Dev Esha Farhan Gauri Harsh Isha Jatin Kavya Karan Lata Manav Neha Nikhil Ojas Pooja Pranav Radhika Rahul Sana Siddharth Tanvi Tushar Uma Varun Vidya Yash Zoya".split(" ");
const LAST = "Agarwal Bose Chavan Desai Fernandes Gokhale Hegde Iyer Jadhav Kulkarni Lobo Menon Naidu Patil Qureshi Rao Shah Thomas Verma Yadav".split(" ");
const METHODS: PayMethod[] = ["RAZORPAY", "RAZORPAY", "UPI_MANUAL", "UPI_MANUAL", "CASH", "CARD_MANUAL"];

// Small seeded generator so every reset gives the same gym
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seed(): DB {
  const rand = rng(20);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const now = Date.now();
  const today = startOfDay(now).getTime();
  const iso = (t: number) => new Date(t).toISOString();

  const members: Member[] = [];
  const payments: Payment[] = [];
  const reminders: Reminder[] = [];
  let pay = 0;

  // Builds a member's whole payment history from the day they joined.
  // fate: "current" keeps paying, "late" hasn't paid the latest cycle, "left" stopped a while ago.
  const addMember = (m: Omit<Member, "endDate" | "active" | "createdAt" | "startDate">, joined: number, fate: "current" | "late" | "left") => {
    const plan = DEFAULT_PLANS.find((p) => p.id === m.planId)!;
    const len = plan.durationDays * DAY;
    let due = joined;
    const cycles: number[] = [];
    while (due <= now) {
      cycles.push(due);
      due += len;
    }
    if (fate === "left" && cycles.length > 1) cycles.length = Math.max(1, Math.floor(cycles.length / 2));
    if (fate === "late" && cycles.length > 1) cycles.pop();
    cycles.forEach((c, i) => {
      const paidAt = Math.min(now - 3_600_000 * (1 + Math.floor(rand() * 8)), c + (i ? Math.floor(rand() * 3) * DAY : 0) + (9 + Math.floor(rand() * 10)) * 3_600_000);
      payments.push({
        id: `pay_${++pay}`, memberId: m.id, amountPaise: plan.amountPaise, status: "PAID",
        method: pick(METHODS), dueDate: iso(c), paidAt: iso(paidAt), recordedBy: null, note: "",
      });
    });
    const end = cycles[cycles.length - 1] + len;
    const gone = end < today - 45 * DAY;
    if (!gone && end < now + 7 * DAY) {
      payments.push({
        id: `pay_${++pay}`, memberId: m.id, amountPaise: plan.amountPaise,
        status: end < today ? "OVERDUE" : "PENDING",
        method: null, dueDate: iso(end), paidAt: null, recordedBy: null, note: "",
      });
      if (end < today - 2 * DAY)
        reminders.push({
          id: `rem_${pay}`, memberId: m.id, channel: rand() > 0.2 ? "WHATSAPP" : "SMS", status: "SENT",
          message: `Hi ${m.name.split(" ")[0]}, your PowerGym membership fee is overdue.`, createdAt: iso(today - 2 * DAY + 10 * 3_600_000),
        });
    }
    members.push({ ...m, startDate: iso(joined), endDate: iso(end), active: !gone, createdAt: iso(joined) });
  };

  // The member you see in the portal: on Monthly, four days left
  addMember(
    { id: DEMO_MEMBER_ID, name: "Aarav Mehta", phone: "+915550100001", email: "aarav@example.com", planId: "p_month", notes: "Trains mornings. Working on squat depth." },
    today + 4 * DAY - 30 * DAY * 7, "current",
  );

  const used = new Set(["Aarav Mehta"]);
  for (let i = 0; i < 84; i++) {
    let name = "";
    do name = `${pick(FIRST)} ${pick(LAST)}`; while (used.has(name));
    used.add(name);
    const r = rand();
    const planId = r < 0.56 ? "p_month" : r < 0.84 ? "p_quarter" : "p_year";
    // Joins spread over 13 months, weighted towards recent ones so the gym is growing
    const joined = today - Math.floor(Math.pow(rand(), 1.35) * 390) * DAY;
    const f = rand();
    addMember(
      { id: `m_${i + 1}`, name, phone: `+9155501${String(10002 + i * 37).slice(-5)}`, email: `${name.toLowerCase().replace(" ", ".")}@example.com`, planId, notes: "" },
      joined, f < 0.14 ? "late" : f < 0.27 ? "left" : "current",
    );
  }

  return {
    version: DB_VERSION,
    settings: { name: "PowerGym", businessType: "gym", phone: "+915550100000", brandColor: "#ff5a1f", reminderTemplate: DEFAULT_TEMPLATE },
    plans: DEFAULT_PLANS.map((p) => ({ ...p })),
    members,
    payments,
    reminders,
    users: [
      { id: "u_owner", name: "Vikram Joshi", email: "owner@example.com", role: "OWNER", active: true, createdAt: iso(today - 400 * DAY) },
      { id: "u_admin", name: "Meera Iyer", email: "admin@example.com", role: "ADMIN", active: true, createdAt: iso(today - 310 * DAY) },
      { id: "u_staff", name: "Rohan Deshmukh", email: "staff@example.com", role: "STAFF", active: true, createdAt: iso(today - 120 * DAY) },
      { id: "u_staff2", name: "Ananya Rao", email: "ananya@example.com", role: "STAFF", active: true, createdAt: iso(today - 64 * DAY) },
    ],
    audit: [],
    enquiries: [
      { id: "e_1", name: "Sameer Kale", phone: "+915550177001", interest: "Barbell basics, Saturday 8:00 am", createdAt: iso(now - 5 * 3_600_000), handled: false },
      { id: "e_2", name: "Priya Nambiar", phone: "+915550177002", interest: "Quarterly plan", createdAt: iso(now - 26 * 3_600_000), handled: false },
    ],
  };
}
