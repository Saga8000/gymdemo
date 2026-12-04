// Shapes mirror src/db/schema.ts in the blueprint (section 4) so the mock store
// can be swapped for real API calls in Phase 1. Dates are ISO strings.

export type Role = "SUPER_ADMIN" | "OWNER" | "ADMIN" | "STAFF" | "MEMBER";
export type PayStatus = "PENDING" | "PAID" | "OVERDUE" | "FAILED" | "REFUNDED";
export type PayMethod = "RAZORPAY" | "UPI_MANUAL" | "CASH" | "CARD_MANUAL" | "BANK_TRANSFER";
export type Channel = "WHATSAPP" | "SMS";
export type BusinessType = "gym" | "tuition" | "clinic";

export interface Settings {
  name: string;
  businessType: BusinessType;
  phone: string;
  brandColor: string;
  reminderTemplate: string;
}
export interface Plan {
  id: string;
  name: string;
  amountPaise: number;
  durationDays: number;
  active: boolean;
}
export interface Member {
  id: string;
  name: string;
  phone: string;
  email: string;
  planId: string | null;
  startDate: string;
  endDate: string | null;
  active: boolean;
  notes: string;
  createdAt: string;
}
export interface Payment {
  id: string;
  memberId: string;
  amountPaise: number;
  status: PayStatus;
  method: PayMethod | null;
  dueDate: string;
  paidAt: string | null;
  recordedBy: string | null;
  note: string;
}
export interface Reminder {
  id: string;
  memberId: string;
  channel: Channel;
  status: "QUEUED" | "SENT" | "FAILED";
  message: string;
  createdAt: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}
export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}
export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  interest: string;
  createdAt: string;
  handled: boolean;
}
export interface DB {
  version: number;
  settings: Settings;
  plans: Plan[];
  members: Member[];
  payments: Payment[];
  reminders: Reminder[];
  users: User[];
  audit: AuditLog[];
  enquiries: Enquiry[];
}
export interface Session {
  role: Role;
  name: string;
  userId: string;
  memberId?: string;
}
