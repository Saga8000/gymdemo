import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Same headers as the blueprint (section 6). React's dev tooling needs eval,
// and the landing page embeds an OpenStreetMap frame.
const headers = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-src https://www.openstreetmap.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const base = process.env.PAGES_BASE; // set when building for GitHub Pages, e.g. /gymdemo

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
  ...(base
    ? { output: "export", basePath: base, trailingSlash: true, env: { NEXT_PUBLIC_BASE: base }, images: { loader: "custom", loaderFile: "./src/lib/pages-image.ts" } }
    : { headers: async () => [{ source: "/(.*)", headers }] }),
};

export default config;
