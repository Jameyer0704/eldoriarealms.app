import { withSentryConfig } from "@sentry/nextjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH_SECURITY_HEADERS } from "./lib/security/launch-headers.mjs";

const tmjJsonLoader = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "scripts/world2d/tmj-json-loader.cjs",
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.tmj": {
        loaders: [tmjJsonLoader],
        as: "*.js",
      },
    },
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.tmj$/,
      type: "json",
    });
    return config;
  },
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
    // /images and /world filenames are stable and overwritten in place, so they
    // are not content-addressed. A one-day TTL with a week of SWR lets caches
    // reuse bytes without pinning a replaced file for a year.
    const publicAssetCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=86400, stale-while-revalidate=604800",
      },
    ];
    return [
      {
        source: "/:path*",
        headers: LAUNCH_SECURITY_HEADERS,
      },
      { source: "/og.png", headers: longCache },
      { source: "/opengraph-image", headers: longCache },
      { source: "/favicon.ico", headers: longCache },
      {
        // Match files, not App Router HTML. Legacy PNG URLs still rewrite here.
        source: "/images/:path*\\.(webp|png|jpg|jpeg|svg)",
        headers: publicAssetCache,
      },
      {
        // /world and /world/[slug] are HTML/OG routes; only public/world files match.
        source: "/world/:path*\\.(webp|png|jpg|jpeg|svg|json|tmj|tsj|md|mp3|ogg|m4a)",
        headers: publicAssetCache,
      },
    ];
  },
  async rewrites() {
    // Keep legacy PNG URLs working after the WebP re-encode, including the
    // world-canvas fallback that still requests /images/world-map.png.
    return {
      beforeFiles: [
        { source: "/images/world-map.png", destination: "/images/world-map.webp" },
        { source: "/images/hero-banner.png", destination: "/images/hero-banner.webp" },
        { source: "/images/hero-action.png", destination: "/images/hero-action.webp" },
        {
          source: "/images/dungeons-20-26-20daggers-20in-20action.png",
          destination: "/images/dungeons-20-26-20daggers-20in-20action.webp",
        },
      ],
    };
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
