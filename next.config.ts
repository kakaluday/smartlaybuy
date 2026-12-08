import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
      },
      {
        protocol: "https",
        hostname: "img.chrisco.co.nz",
      },
    ],
  },
};

export default nextConfig;
