import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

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
  // Sentry DSN for the browser SDK (instrumentation-client.ts). A DSN only allows sending events to
  // our Sentry project, it is not a secret key (Sentry docs). Browser events go through our own
  // server (tunnel), so the CSP needs no Sentry host.
  env: {
    SENTRY_DSN: process.env.SENTRY_DSN ?? "",
    SENTRY_ENVIRONMENT: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The service worker must always be revalidated so updates reach installed apps.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "visnujan-baskaran",
  project: "ai-travelagency",
  // Readable stack traces: source maps are uploaded only when SENTRY_AUTH_TOKEN is set (build env),
  // then deleted from the public build output.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
  widenClientFileUpload: true,
  silent: !process.env.CI,
  telemetry: false,
});
