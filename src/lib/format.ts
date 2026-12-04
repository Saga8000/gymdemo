import type { Channel, PayMethod, PayStatus } from "./types";

export const DAY = 86_400_000;

export const inr = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });

/** ₹1,500 stays in full; ₹2,45,000 becomes ₹2.45L */
export const inrCompact = (paise: number) => {
  const r = paise / 100;
  if (r >= 1e7) return `₹${+(r / 1e7).toFixed(2)}Cr`;
  if (r >= 1e5) return `₹${+(r / 1e5).toFixed(2)}L`;
  return inr(paise);
};

export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "None";
export const fullDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "None";
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const startOfDay = (d: Date | number | string) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
/** Whole calendar days from today; negative is in the past */
export const daysFromNow = (iso: string) =>
  Math.round((startOfDay(iso).getTime() - startOfDay(new Date()).getTime()) / DAY);

export const relativeDay = (iso: string) => {
  const d = daysFromNow(iso);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  return d > 0 ? `In ${d} days` : `${-d} days ago`;
};

export const phonePretty = (p: string) => p.replace(/^(\+91)(\d{5})(\d{5})$/, "$1 $2 $3");

/** "98765 43210", "098765…" or "+9198765…" to E.164; null when it isn't a phone number */
export const toE164 = (raw: string) => {
  const d = raw.replace(/[\s()-]/g, "");
  const full = d.startsWith("+") ? d : "+91" + d.replace(/^0/, "");
  if (full.startsWith("+91")) return /^\+91\d{10}$/.test(full) ? full : null;
  return /^\+[1-9]\d{9,14}$/.test(full) ? full : null;
};

export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const initials = (n: string) =>
  n.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export const METHOD_LABEL: Record<PayMethod, string> = {
  RAZORPAY: "Online",
  UPI_MANUAL: "UPI",
  CASH: "Cash",
  CARD_MANUAL: "Card",
  BANK_TRANSFER: "Bank transfer",
};
export const STATUS_LABEL: Record<PayStatus, string> = {
  PAID: "Paid",
  PENDING: "Pending",
  OVERDUE: "Overdue",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};
export const CHANNEL_LABEL: Record<Channel, string> = { WHATSAPP: "WhatsApp", SMS: "SMS" };
