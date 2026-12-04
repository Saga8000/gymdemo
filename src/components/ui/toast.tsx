"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Info } from "lucide-react";
import { useSyncExternalStore } from "react";

type Toast = { id: number; text: string; tone: "good" | "info" };
let toasts: Toast[] = [];
const subs = new Set<() => void>();
const none: Toast[] = [];
const set = (t: Toast[]) => {
  toasts = t;
  subs.forEach((s) => s());
};

export function toast(text: string, tone: Toast["tone"] = "good") {
  const id = Date.now() + Math.random();
  set([...toasts.slice(-2), { id, text, tone }]);
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), 4200);
}

export function Toaster() {
  const list = useSyncExternalStore((l) => (subs.add(l), () => void subs.delete(l)), () => toasts, () => none);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {list.map((t) => (
          <motion.p
            key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-raised2 py-3 pl-3.5 pr-5 text-[15px] font-medium shadow-2xl"
          >
            {t.tone === "good" ? <Check size={18} className="text-good" aria-hidden /> : <Info size={18} className="text-muted" aria-hidden />}
            {t.text}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}
