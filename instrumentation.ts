import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Dev-only local play harness: offline narrator, no outbound provider calls.
    if (process.env.NODE_ENV !== "production" && process.env.ELDORIA_DEV_HARNESS === "1") {
      const { installOfflineNarrator } = await import("./lib/dev-harness/offline-narrator");
      installOfflineNarrator();
      // Load the DB factory now so Better Auth captures the local signing value
      // in the same order regardless of which route loads first.
      await import("./lib/db/index");
    }
    await import("./sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
