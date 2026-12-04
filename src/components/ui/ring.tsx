"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/** Progress ring. `value` is 0 to 1. */
export function Ring({ value, size = 160, stroke = 12, color = "rgb(var(--brand))", label, children }: { value: number; size?: number; stroke?: number; color?: string; label: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const still = useReducedMotion();
  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth={stroke} />
        {v > 0 && (
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c}
            initial={{ strokeDashoffset: still ? c * (1 - v) : c }} whileInView={{ strokeDashoffset: c * (1 - v) }} animate={{ strokeDashoffset: c * (1 - v) }}
            viewport={{ once: true }} transition={{ duration: still ? 0 : 1, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
