"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand";
import { btn, cx } from "@/components/ui";
import { LiftButton } from "@/components/ui/lift";
import { GlassPane } from "./Glass";
import { useTrial } from "./trial";

const LINKS = [["#floor", "The floor"], ["#classes", "Classes"], ["#coaches", "Coaches"], ["#plans", "Plans"], ["#visit", "Visit"]];

export function Nav() {
  const openTrial = useTrial();
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  return (
    <header className={cx("fixed inset-x-0 top-0 z-40", menu && "bg-bg")}>
      <div className={cx("relative mx-auto flex h-[72px] w-full max-w-[1320px] items-center justify-between gap-6 px-5 transition-transform duration-300 ease-out sm:px-8 lg:px-12", solid && !menu && "translate-y-2.5")}>
        <div aria-hidden className="absolute inset-x-2 inset-y-1 -z-10 sm:inset-x-4 lg:inset-x-7"><GlassPane on={solid && !menu} /></div>
        <a href="#top" className="rounded" aria-label="Back to top"><Wordmark /></a>
        <nav aria-label="Main" className="hidden gap-1 lg:flex">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="rounded-full px-3.5 py-2 text-[15px] text-ink/75 transition-colors hover:bg-white/[0.07] hover:text-ink">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={btn("ghost", "md", "hidden sm:inline-flex")}>Sign in</Link>
          <LiftButton size="md" className="!hidden sm:!inline-flex" onClick={() => openTrial()}>Book a free trial</LiftButton>
          <button type="button" aria-expanded={menu} aria-controls="menu" aria-label={menu ? "Close menu" : "Open menu"} onClick={() => setMenu(!menu)} className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-white/10 lg:hidden">
            {menu ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>
      {menu && (
        <nav id="menu" aria-label="Main" className="wrap flex h-[calc(100dvh-73px)] flex-col pb-8 pt-4 lg:hidden">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setMenu(false)} className="display border-b border-white/10 py-4 text-4xl">{label}</a>
          ))}
          <div className="mt-auto grid gap-3">
            <LiftButton onClick={() => { setMenu(false); openTrial(); }}>Book a free trial</LiftButton>
            <Link href="/login" className={btn("outline", "lg")}>Sign in</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
