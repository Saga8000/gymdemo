import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BrandTheme } from "@/components/brand";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

// Both fonts are self-hosted, so the site makes no request to a font service
const display = localFont({
  src: [
    { path: "./fonts/ClashDisplay-Semibold.woff2", weight: "600" },
    { path: "./fonts/ClashDisplay-Bold.woff2", weight: "700" },
  ],
  variable: "--font-display",
  display: "swap",
});
const text = localFont({
  src: "./fonts/InterTight-Variable.woff2",
  weight: "100 900",
  variable: "--font-text",
  display: "swap",
});

// Inter Tight keeps the rupee sign in a separate file; this loads it for that one character
const rupee = localFont({
  src: "./fonts/InterTight-Rupee.woff2",
  weight: "100 900",
  variable: "--font-rupee",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B9" }],
});

// Digits and % only (2 KB), for the loading screen
const digits = localFont({
  src: "./fonts/BodoniModa-Digits.woff2",
  weight: "700",
  variable: "--font-digits",
  display: "block",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "PowerGym: strength gym in Baner, Pune", template: "%s | PowerGym" },
  description: "Coached classes, calibrated plates and doors that open at 5 am. Book a free trial session at PowerGym in Baner, Pune.",
};
export const viewport: Viewport = { themeColor: "#0b0b0f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${text.variable} ${rupee.variable} ${digits.variable}`}>
      <body>
        <BrandTheme />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
