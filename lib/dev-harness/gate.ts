/**
 * Dev-only local play harness gate.
 *
 * The harness swaps the Postgres client for an in-process SQLite stand-in so
 * guest and signed-in play can run locally with no database and no secrets.
 *
 * It is on only when ELDORIA_DEV_HARNESS=1 AND NODE_ENV is not "production".
 * `next build` / `next start` set NODE_ENV=production, and Next inlines
 * `process.env.NODE_ENV` at build time, so a production build folds this to
 * false no matter what ELDORIA_DEV_HARNESS says at runtime.
 */
export const DEV_HARNESS_ENV = "ELDORIA_DEV_HARNESS"

import { randomBytes } from "node:crypto"

type EnvLike = Record<string, string | undefined>

export function isDevHarnessEnabled(
  env: EnvLike = { NODE_ENV: process.env.NODE_ENV, ELDORIA_DEV_HARNESS: process.env.ELDORIA_DEV_HARNESS },
): boolean {
  return env.NODE_ENV !== "production" && env.ELDORIA_DEV_HARNESS === "1"
}

/** Optional file path for a file-backed store. Default is in-memory. */
export function devHarnessStorePath(env: EnvLike = process.env): string {
  const p = env.ELDORIA_DEV_HARNESS_STORE?.trim()
  return p ? p : ":memory:"
}

/**
 * Local placeholder secrets so guest cookies and IP hashing work without any
 * real secret. Only fills variables that are unset, and only when the harness
 * is enabled (never in production).
 */
export function ensureHarnessLocalSecrets(env: NodeJS.ProcessEnv = process.env): void {
  if (!isDevHarnessEnabled({ NODE_ENV: env.NODE_ENV, ELDORIA_DEV_HARNESS: env.ELDORIA_DEV_HARNESS })) return
  if (!env.BETTER_AUTH_SECRET?.trim()) {
    env.BETTER_AUTH_SECRET = "dev-harness-local-only-" + randomBytes(24).toString("hex")
  }
  if (!env.CONSENT_IP_SALT?.trim()) env.CONSENT_IP_SALT = env.BETTER_AUTH_SECRET
}

