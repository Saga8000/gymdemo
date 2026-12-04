"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, CreditCard, Globe, LayoutDashboard, LogOut, Menu, PanelLeft, Search, Settings, ShieldCheck, Tags, Users, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PlateMark } from "@/components/brand";
import { Avatar, IconButton, Skeleton, btn, cx } from "@/components/ui";
import { TYPES } from "@/config/business-types";
import { phonePretty } from "@/lib/format";
import { ROLE_LABEL, can, type Action } from "@/lib/permissions";
import { signOut, useDB, useSession } from "@/lib/store";

const NAV: { href: string; label: string; icon: LucideIcon; needs?: Action }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, needs: "dashboard.view" },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/reminders", label: "Reminders", icon: BellRing },
  { href: "/admin/plans", label: "Plans", icon: Tags, needs: "plans.edit" },
  { href: "/admin/users", label: "Team access", icon: ShieldCheck, needs: "users.manage" },
  { href: "/admin/settings", label: "Settings", icon: Settings, needs: "settings.edit" },
];

function MemberSearch() {
  const db = useDB();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(), digits = s.replace(/\D/g, "");
    if (!db || !s) return [];
    return db.members.filter((m) => m.name.toLowerCase().includes(s) || (digits.length > 2 && m.phone.includes(digits))).slice(0, 6);
  }, [db, q]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const go = (id: string) => {
    setQ("");
    setOpen(false);
    input.current?.blur();
    router.push(`/admin/members/view?id=${id}`);
  };
  const people = TYPES[db?.settings.businessType ?? "gym"].people.toLowerCase();

  return (
    <div className="relative w-full max-w-md" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search size={17} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
      <input
        ref={input} value={q} role="combobox" aria-expanded={open && !!q.trim()} aria-controls="member-hits" aria-activedescendant={hits[at] ? `hit-${hits[at].id}` : undefined} aria-label={`Find ${people}`}
        placeholder={`Find ${people} by name or phone`} className="field pl-10"
        onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setAt(0); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
          if (e.key === "Enter" && hits[at]) go(hits[at].id);
          if (e.key === "Escape") { setQ(""); setOpen(false); }
        }}
      />
      {open && q.trim() && (
        <ul id="member-hits" role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-white/15 bg-raised2 p-1.5 shadow-2xl">
          {hits.map((m, i) => (
            <li key={m.id} id={`hit-${m.id}`} role="option" aria-selected={i === at}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => go(m.id)} onMouseEnter={() => setAt(i)} className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", i === at && "bg-white/10")}>
                <Avatar name={m.name} />
                <span><span className="block font-medium">{m.name}</span><span className="text-sm text-muted">{phonePretty(m.phone)}</span></span>
              </button>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-3 text-[15px] text-muted">No one matches &ldquo;{q.trim()}&rdquo;.</li>}
        </ul>
      )}
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const db = useDB();
  const session = useSession();
  const router = useRouter();
  const path = usePathname();
  const [slim, setSlim] = useState(false);
  const [menu, setMenu] = useState(false);
  const role = session?.role;
  const items = NAV.filter((n) => !n.needs || can(role, n.needs));
  const here = NAV.find((n) => (n.href === "/admin" ? path === n.href : path.startsWith(n.href)));
  const blocked = !!role && !!here?.needs && !can(role, here.needs);

  const account = db?.users.find((u) => u.id === session?.userId);
  const revoked = !!db && !!session && session.role !== "MEMBER" && (!account?.active || account.role !== session.role);
  useEffect(() => {
    if (revoked) signOut();
  }, [revoked]);
  useEffect(() => {
    if (session === null) router.replace("/login");
    else if (session?.role === "MEMBER") router.replace("/login");
    else if (blocked && path === "/admin") router.replace("/admin/members");
  }, [session, blocked, path, router]);
  useEffect(() => setMenu(false), [path]);

  if (!db || !session || session.role === "MEMBER")
    return (
      <div className="flex min-h-screen" aria-busy="true" aria-label="Loading">
        <div className="hidden w-60 border-r border-white/10 p-4 lg:block"><Skeleton className="h-9 w-36" /><div className="mt-8 space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}</div></div>
        <div className="flex-1 p-5 lg:p-8"><Skeleton className="h-11 max-w-md" /><div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div></div>
      </div>
    );

  const label = (n: (typeof NAV)[number]) => (n.href === "/admin/members" ? TYPES[db.settings.businessType].people : n.label);

  const side = (mini: boolean) => (
    <>
      <div className={cx("flex h-[68px] items-center gap-2.5 overflow-hidden", mini ? "justify-center" : "px-5")}>
        <PlateMark className="size-7 shrink-0" />
        {!mini && <span className="truncate font-display text-lg font-semibold tracking-tight">{db.settings.name}</span>}
      </div>
      <nav aria-label="Admin" className="flex-1 space-y-1 px-3 py-2">
        {items.map((n) => {
          const on = n === here;
          return (
            <Link
              key={n.href} href={n.href} aria-current={on ? "page" : undefined} title={mini ? label(n) : undefined} aria-label={mini ? label(n) : undefined}
              className={cx("flex h-11 items-center gap-3 rounded-lg text-[15px] font-medium transition-colors", mini ? "justify-center" : "px-3", on ? "bg-white/10 text-ink" : "text-muted hover:bg-white/5 hover:text-ink")}
            >
              <n.icon size={19} aria-hidden className={on ? "text-brand" : undefined} />{!mini && label(n)}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link href="/" title="View website" aria-label="View website" className={cx("flex h-11 items-center gap-3 rounded-lg text-[15px] font-medium text-muted hover:bg-white/5 hover:text-ink", mini ? "justify-center" : "px-3")}><Globe size={19} aria-hidden />{!mini && "View website"}</Link>
        <button type="button" onClick={() => signOut()} title="Sign out" aria-label="Sign out" className={cx("flex h-11 w-full items-center gap-3 rounded-lg text-[15px] font-medium text-muted hover:bg-white/5 hover:text-ink", mini ? "justify-center" : "px-3")}><LogOut size={19} aria-hidden />{!mini && "Sign out"}</button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className={cx("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-raised/50 transition-[width] duration-300 ease-out lg:flex", slim ? "w-[72px]" : "w-60")}>{side(slim)}</aside>
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="absolute inset-0 bg-black/70" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-white/10 bg-raised">
            <IconButton label="Close menu" icon={X} onClick={() => setMenu(false)} className="absolute right-3 top-3" />
            {side(false)}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b border-white/10 bg-bg/85 px-4 backdrop-blur-xl lg:px-8">
          <IconButton label="Open menu" icon={Menu} onClick={() => setMenu(true)} className="-ml-2 lg:hidden" />
          <IconButton label={slim ? "Expand sidebar" : "Collapse sidebar"} icon={PanelLeft} onClick={() => setSlim(!slim)} className="-ml-3 hidden lg:grid" />
          <MemberSearch />
          <div className="ml-auto flex items-center gap-3">
            <p className="hidden text-right leading-tight md:block"><span className="block text-[15px] font-medium">{session.name}</span><span className="text-sm text-muted">{ROLE_LABEL[session.role]}</span></p>
            <Avatar name={session.name} />
          </div>
        </header>
        <main className="mx-auto max-w-[1280px] px-4 py-7 lg:px-8 lg:py-9">
          {blocked ? (
            <div className="py-24 text-center">
              <h1 className="text-2xl font-semibold">Your role can&rsquo;t open {here?.label.toLowerCase()}</h1>
              <p className="mt-2 text-muted">Ask an owner or admin if you need it.</p>
              <Link href="/admin/members" className={btn("quiet", "md", "mt-6")}>Go to {TYPES[db.settings.businessType].people.toLowerCase()}</Link>
            </div>
          ) : children}
        </main>
      </div>
    </div>
  );
}

export const PageHead = ({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div><h1 className="text-[1.9rem] font-semibold leading-tight tracking-tight">{title}</h1>{text && <p className="mt-1 text-muted">{text}</p>}</div>
    {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
  </div>
);
