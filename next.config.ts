import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import withPWAInit from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Uploaded images are stored as data URIs and submitted via a Server Action.
    // A document template carries up to four of them (~700KB each), and an archive
    // record carries one scanned file of up to 5MB.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

/**
 * @ducanh2912/next-pwa only hooks into the webpack config, which conflicts with
 * Turbopack (the Next.js 16 default for `next dev`). Only wrap the config with
 * PWA/webpack during production builds (`npm run build` uses `next build --webpack`),
 * so `next dev` keeps using Turbopack untouched.
 */
export default function config(phase: string) {
  if (phase !== PHASE_PRODUCTION_BUILD) {
    return nextConfig;
  }

  const withPWA = withPWAInit({
    dest: "public",
    register: true,
    workboxOptions: {
      skipWaiting: true,
    },
  });

  return withPWA(nextConfig);
}
