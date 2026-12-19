import "server-only"

import { createHash } from "node:crypto"

function clientIpFromHeaders(headerList: Headers): string {
  const fwd = headerList.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return headerList.get("x-real-ip") ?? "unknown"
}

function consentIpSalt(): string {
  const salt = process.env.CONSENT_IP_SALT?.trim() || process.env.BETTER_AUTH_SECRET?.trim()
  if (!salt) {
    throw new Error("CONSENT_IP_SALT or BETTER_AUTH_SECRET must be set to hash guest consent IPs")
  }
  return salt
}

export function hashGuestConsentIp(rawIp: string): string {
  return createHash("sha256").update(`${rawIp}:${consentIpSalt()}`, "utf8").digest("hex")
}

export function hashGuestConsentIpFromHeaders(headerList: Headers): string {
  return hashGuestConsentIp(clientIpFromHeaders(headerList))
}