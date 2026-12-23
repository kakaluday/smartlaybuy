import type { NextConfig } from "next";

/**
 * Conservative headers that work with Next.js inline scripts, self-hosted Geist
 * fonts, and Airwallex hosted checkout redirects. A nonce-based script CSP is
 * left for a later change so checkout is not blocked.
 */
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  {
    key: "Content-Security-Policy",
    value: "upgrade-insecure-requests; frame-ancestors 'self'",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pdf-lib"],
  images: {
    localPatterns: [
      { pathname: "/products/**", search: "" },
      { pathname: "/hero/**", search: "" },
      { pathname: "/smart-laybuy-logo.png", search: "" },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.wixstatic.com",
        pathname: "/media/**",
        search: "",
      },
      {
        protocol: "https",
        hostname: "img.chrisco.co.nz",
        pathname: "/chrisco-nz/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
