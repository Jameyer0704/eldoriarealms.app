import "server-only"

import { createHash } from "node:crypto"

export function consentIpSalt(env: Record<string, string | undefined> = process.env): string {
  const salt = env.CONSENT_IP_SALT?.trim() || env.BETTER_AUTH_SECRET?.trim()
  if (!salt) {
    throw new Error("CONSENT_IP_SALT or BETTER_AUTH_SECRET must be set to hash consent IPs")
  }
  return salt
}

export function hashConsentIp(rawIp: string, env: Record<string, string | undefined> = process.env): string {
  return createHash("sha256").update(`${rawIp}:${consentIpSalt(env)}`, "utf8").digest("hex")
}

export function clientIpFromHeaders(headerList: Headers): string {
  const fwd = headerList.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return headerList.get("x-real-ip") ?? "unknown"
}

export function hashConsentIpFromHeaders(
  headerList: Headers,
  env: Record<string, string | undefined> = process.env,
): string {
  return hashConsentIp(clientIpFromHeaders(headerList), env)
}