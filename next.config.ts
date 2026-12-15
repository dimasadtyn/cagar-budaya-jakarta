import type { NextConfig } from "next";

const basePath = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dinaskebudayaan.jakarta.go.id").pathname.replace(
  /\/$/,
  "",
);

// Static export: out/ is served as plain files, by Cloudflare or any other web server.
// Security headers live in public/_headers and server/ (see docs/03-technical-decisions.md).
const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
