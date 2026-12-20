import { withSentryConfig } from "@sentry/nextjs";
import { LAUNCH_SECURITY_HEADERS } from "./lib/security/launch-headers.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async redirects() {
    // Redirect old player-facing links, not the legacy OAuth/API callbacks.
    return [
      ...["/game/:path*", "/join/:path*", "/invite/:path*"].map((source) => ({
        source,
        has: [{ type: "host", value: "v0-dungeons-and-dragons-game-silk\\.vercel\\.app" }],
        destination: `https://eldoriarealms.app${source}`,
        permanent: false,
      })),
    ];
  },
  async headers() {
    const longCache = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      {
        source: "/:path*",
        headers: LAUNCH_SECURITY_HEADERS,
      },
      { source: "/og.png", headers: longCache },
      { source: "/opengraph-image", headers: longCache },
      { source: "/favicon.ico", headers: longCache },
      { source: "/images/:path*", headers: longCache },
      { source: "/:path*.png", headers: longCache },
      { source: "/:path*.jpg", headers: longCache },
      { source: "/:path*.jpeg", headers: longCache },
      { source: "/:path*.webp", headers: longCache },
      { source: "/:path*.gif", headers: longCache },
      { source: "/:path*.svg", headers: longCache },
      { source: "/:path*.ico", headers: longCache },
      { source: "/:path*.avif", headers: longCache },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "blob.vercel-storage.com" },
    ],
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Automatically annotate React components to show their full name in breadcrumbs and session replay
  reactComponentAnnotation: {
    enabled: true,
  },

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  // Hides source maps from generated client bundles
  hideSourceMaps: true,

  // Automatically tree-shake Sentry logger statements to reduce bundle size
  disableLogger: true,

  // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
  // See the following for more information:
  // https://docs.sentry.io/product/crons/
  // https://vercel.com/docs/cron-jobs
  automaticVercelMonitors: true,
});
