import { fileURLToPath } from "node:url";

const isDev = process.env.NODE_ENV !== "production";
const authDomain = process.env.NEXT_PUBLIC_authDomain;
// reCAPTCHA (for App Check) is only allowed when App Check is configured.
const appCheck = !!process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
const recaptcha = appCheck ? " https://www.google.com https://www.gstatic.com" : "";

// Everything the Firebase web SDK talks to (Firestore, Auth, callable Functions)
// plus the Google sign-in popup. 'unsafe-inline' scripts are needed for Next's
// inline bootstrap unless the site moves to per-request nonces, which would make
// every page dynamic; the other directives still block plugins, framing, <base>
// hijacking and form/exfiltration targets.
const csp = [
  "default-src 'self'",
  // Vercel Analytics loads from this site (/_vercel/insights) in production;
  // only its debug script, used in development, comes from elsewhere.
  `script-src 'self' 'unsafe-inline' https://apis.google.com${recaptcha}${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Cover images: pages load them through /_next/image ('self'); the Blob host
  // is for the editor's preview and any direct use.
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.public.blob.vercel-storage.com",
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    "https://firestore.googleapis.com",
    "https://identitytoolkit.googleapis.com",
    "https://securetoken.googleapis.com",
    "https://www.googleapis.com",
    "https://apis.google.com",
    "https://*.cloudfunctions.net",
    "https://firebaseinstallations.googleapis.com",
    // Cover uploads go straight from the admin's browser to Vercel Blob.
    "https://vercel.com",
    appCheck ? "https://content-firebaseappcheck.googleapis.com https://www.google.com" : "",
    isDev ? "ws://localhost:*" : "",
  ]
    .filter(Boolean)
    .join(" "),
  `frame-src https://accounts.google.com${authDomain ? ` https://${authDomain}` : ""}${recaptcha}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Firebase's signInWithPopup needs to talk to the popup it opens.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    // Only this site's cover uploads, no query strings. Uploads are JPEGs of
    // at most 5 MB, so refuse anything bigger.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/covers/**",
        search: "",
      },
    ],
    maximumResponseBody: 6_000_000,
  },
  // A stray lockfile in the home directory otherwise makes Next guess the wrong root.
  outputFileTracingRoot: fileURLToPath(new URL(".", import.meta.url)),
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/login", headers: noIndex },
      { source: "/admin/:path*", headers: noIndex },
      { source: "/admin", headers: noIndex },
      { source: "/unsubscribe", headers: noIndex },
      { source: "/subscribe/:path*", headers: noIndex },
    ];
  },
};

export default nextConfig;
