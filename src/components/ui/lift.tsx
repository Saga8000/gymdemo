import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from ".";

// The site's own button: a weight plate sits at the end and rolls along the button when you point at it.
// Styles are under "Plate button" in globals.css.

/** A bumper plate seen from the front. Colours come from --plate and --mark. Small ones get dashes where the lettering goes. */
export const PlateMark = ({ className, name, kg = 25 }: { className?: string; name?: string; kg?: number }) => (
  <svg viewBox="0 0 100 100" aria-hidden className={className}>
    <circle cx="50" cy="50" r="50" fill="var(--plate)" />
    <circle cx="50" cy="50" r="41" fill="none" stroke="var(--mark)" strokeWidth={name ? 2.4 : 5} />
    {name ? (
      <g fill="var(--mark)" textAnchor="middle" className="font-display font-bold">
        {[0, 180].map((a) => (
          <g key={a} transform={`rotate(${a} 50 50)`}>
            <text x="50" y="31" fontSize="17" letterSpacing="-0.6">{kg}</text>
            <path id={`plate-arc${a}`} d="M50 76.5 A26.5 26.5 0 0 1 50 23.5" fill="none" />
            <text fontSize={Math.min(8.4, 68 / name.length)}><textPath href={`#plate-arc${a}`} startOffset="50%">{name.toUpperCase()}</textPath></text>
          </g>
        ))}
        <circle cx="50" cy="50" r="13" />
        <circle cx="50" cy="50" r="5.5" fill="var(--plate)" />
      </g>
    ) : (
      <>
        {[0, 180].map((a) => <path key={a} d="M28.1 35.8 A26 26 0 0 1 71.9 35.8" transform={`rotate(${a} 50 50)`} fill="none" stroke="var(--mark)" strokeWidth="10" strokeDasharray="8.6 3.1" />)}
        <circle cx="50" cy="50" r="10" fill="none" stroke="var(--mark)" strokeWidth="6" />
      </>
    )}
  </svg>
);

const TONE = { brand: "lift-brand", dark: "lift-dark", line: "lift-line" };
const SIZE = { md: "lift-md", lg: "lift-lg" };
type Look = { tone?: keyof typeof TONE; size?: keyof typeof SIZE; className?: string; children: ReactNode };

const look = ({ tone = "brand", size = "lg", className }: Omit<Look, "children">) => cx("lift", TONE[tone], SIZE[size], className);
const Face = ({ children }: { children: ReactNode }) => (
  <>
    <span className="lift-label">{children}</span>
    <span aria-hidden className="lift-track"><PlateMark className="lift-plate" /></span>
  </>
);

export const LiftButton = ({ tone, size, className, children, type = "button", ...p }: Look & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type={type} className={look({ tone, size, className })} {...p}><Face>{children}</Face></button>
);
export const LiftLink = ({ tone, size, className, children, ...p }: Look & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a className={look({ tone, size, className })} {...p}><Face>{children}</Face></a>
);
