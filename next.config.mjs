/** @type {import('next').NextConfig} */

/**
 * The site is fully static and loads nothing but its own assets (fonts are
 * in public/fonts, cut down by art/letters/make.mjs), so the policy can be tight.
 * 'unsafe-inline' is required for Next's inline styles and the pre-paint
 * language script.
 *
 * When SITE.waitlistEndpoint is set to another origin (Formspree, Buttondown),
 * add that origin to connect-src, or the sign-up request will be blocked.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /* one root layout per language, so the page for a wrong address stands on its own */
  experimental: { globalNotFound: true },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // their names change when they do, so a reader never fetches them twice
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  /* Old links land somewhere useful rather than on a 404; temporary, since the
     courses may come back. */
  async redirects() {
    return [{ source: "/map", destination: "/texts", permanent: false }, ...["/stories", "/sruta", "/corrections", "/courses", "/courses/:path*"].map((source) => ({
      source,
      destination: "/",
      permanent: false,
    }))];
  },
};

export default nextConfig;
