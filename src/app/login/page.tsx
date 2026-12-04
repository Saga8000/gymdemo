"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Avatar } from "@/components/ui";
import { DEMO_MEMBER_ID } from "@/lib/seed";
import { signIn, useDB } from "@/lib/store";
import type { Role } from "@/lib/types";

const ACCOUNTS: { role: Role; title: string; text: string }[] = [
  { role: "OWNER", title: "Owner", text: "Dashboard, money, team and settings" },
  { role: "ADMIN", title: "Admin", text: "Runs the gym day to day" },
  { role: "STAFF", title: "Staff", text: "Front desk: members, payments, reminders" },
  { role: "MEMBER", title: "Member", text: "Their own plan, with a button to pay" },
];

export default function Login() {
  const db = useDB();
  const router = useRouter();
  const person = (r: Role) =>
    r === "MEMBER" ? (db?.members.find((m) => m.id === DEMO_MEMBER_ID) ?? db?.members.find((m) => m.active))?.name : db?.users.find((u) => u.role === r && u.active)?.name;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="wrap flex h-[72px] items-center"><Link href="/" className="rounded" aria-label="Back to website"><Wordmark /></Link></header>
      <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center px-5 pb-20 pt-8">
        <h1 className="display text-5xl sm:text-6xl">Who&rsquo;s signing in?</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">Pick a demo account. No password needed, and nothing you change leaves this browser.</p>
        <ul className="mt-8 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
          {ACCOUNTS.map((a) => {
            const name = person(a.role);
            return (
              <li key={a.role}>
                <button
                  type="button" disabled={!name} onClick={() => { signIn(a.role); router.push(a.role === "MEMBER" ? "/portal" : a.role === "STAFF" ? "/admin/members" : "/admin"); }}
                  className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.06] focus-visible:-outline-offset-2 disabled:opacity-50"
                >
                  <Avatar name={name ?? a.title} className="size-11" />
                  <span className="flex-1"><span className="block text-lg font-semibold">{a.title}{name && <span className="ml-2 font-normal text-muted">{name}</span>}</span><span className="text-[15px] text-muted">{db && !name ? "No one has this role right now" : a.text}</span></span>
                  <ChevronRight aria-hidden className="text-faint transition-transform group-hover:translate-x-1 group-hover:text-ink" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-[15px] leading-relaxed text-muted">Try the owner in one tab and the member in another. When the member pays, the owner&rsquo;s dashboard updates by itself.</p>
      </main>
    </div>
  );
}
