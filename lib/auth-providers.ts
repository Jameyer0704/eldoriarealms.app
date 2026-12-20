import "server-only"
import type { BetterAuthOptions } from "better-auth"
import type { SocialProviderAvailability } from "@/lib/auth-return-path"
import { configuredPublicAppOrigin } from "@/lib/auth/auth-email-url"

export type { SocialProviderAvailability }

function envTrim(name: string): string | undefined {
  const value = process.env[name]
  if (value == null) return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

/** Which social buttons to show — derived from env only, no secrets exposed. */
export function getSocialProviderAvailability(): SocialProviderAvailability {
  const google = Boolean(envTrim("GOOGLE_CLIENT_ID") && envTrim("GOOGLE_CLIENT_SECRET"))
  const apple = Boolean(envTrim("APPLE_CLIENT_ID") && envTrim("APPLE_CLIENT_SECRET"))
  return { google, apple }
}

export function buildBetterAuthSocialProviders(): NonNullable<BetterAuthOptions["socialProviders"]> {
  const providers: NonNullable<BetterAuthOptions["socialProviders"]> = {}
  const googleId = envTrim("GOOGLE_CLIENT_ID")
  const googleSecret = envTrim("GOOGLE_CLIENT_SECRET")
  if (googleId && googleSecret) {
    providers.google = {
      clientId: googleId,
      clientSecret: googleSecret,
      prompt: "select_account",
    }
  }
  const appleId = envTrim("APPLE_CLIENT_ID")
  const appleSecret = envTrim("APPLE_CLIENT_SECRET")
  if (appleId && appleSecret) {
    const bundle = envTrim("APPLE_APP_BUNDLE_IDENTIFIER")
    providers.apple = {
      clientId: appleId,
      clientSecret: appleSecret,
      ...(bundle ? { appBundleIdentifier: bundle } : {}),
    }
  }
  return providers
}

function pushOrigin(origins: Set<string>, raw: string | undefined) {
  if (!raw) return
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" && url.protocol !== "http:") return
    origins.add(url.origin)
  } catch {
    /* ignore malformed env */
  }
}

function pushHttpsHost(origins: Set<string>, host: string | undefined) {
  if (!host) return
  const trimmed = host.trim().replace(/\/+$/, "")
  if (!/^[a-z0-9.-]+(?::\d+)?$/i.test(trimmed)) return
  pushOrigin(origins, `https://${trimmed}`)
}

/**
 * Extra trusted origins beyond Better Auth's baseURL default.
 * Includes this Vercel deployment's hosts (preview + production aliases) and,
 * when Apple is configured, `https://appleid.apple.com` (form_post Origin).
 */
export function buildBetterAuthTrustedOrigins(): string[] {
  const origins = new Set<string>()
  pushOrigin(origins, configuredPublicAppOrigin())
  for (const key of ["BETTER_AUTH_URL", "NEXT_PUBLIC_APP_URL"] as const) {
    pushOrigin(origins, envTrim(key))
  }
  for (const key of ["VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"] as const) {
    pushHttpsHost(origins, envTrim(key))
  }
  if (getSocialProviderAvailability().apple) {
    origins.add("https://appleid.apple.com")
  }
  return [...origins]
}

/** Whether Wave 3 affiliate attribution should run for a newly created user. */
export function shouldRunAffiliateAttributionForNewUser(email: string | null | undefined): boolean {
  if (!email) return false
  if (email.endsWith("@anonymous.eldoria")) return false
  return true
}