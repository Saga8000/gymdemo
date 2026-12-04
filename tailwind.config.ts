import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0b0f",
        raised: "#141419",
        raised2: "#1d1d24",
        ink: "#f4f2ee",
        muted: "#a3a2ab",
        faint: "#85848f",
        // per-organisation, set from settings.brandColor
        brand: "rgb(var(--brand) / <alpha-value>)",
        onbrand: "rgb(var(--on-brand) / <alpha-value>)",
        good: "#3ecf5b",
        warn: "#fbb315",
        bad: "#ff6b66",
      },
      fontFamily: {
        display: ["var(--font-rupee)", "var(--font-display)", "var(--font-text)", "sans-serif"],
        sans: ["var(--font-rupee)", "var(--font-text)", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
} satisfies Config;
