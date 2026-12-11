import type { NextConfig } from "next";

// Security headers for every page and API route. Next.js renders small inline scripts without a
// nonce, so script-src keeps 'unsafe-inline'; everything else is restricted to this site.
// Hotel photos and airline logos come from the providers' HTTPS image servers (img-src https:).
const isDev = process.env.NODE_ENV !== "production";
const contentSecurityPolicy = [
  "default-src 'self'",
  // tpembars.com: Travelpayouts «Drive» script, only rendered with TRAVELPAYOUTS_DRIVE=on.
  // Vercel Analytics / Speed Insights load from /_vercel/... in production; only `next dev`
  // pulls their debug scripts from va.vercel-scripts.com.
  `script-src 'self' 'unsafe-inline' https://tpembars.com${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' https://tpembars.com${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The service worker must always be revalidated so updates reach installed apps.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] },
    ];
  },
};

export default nextConfig;
