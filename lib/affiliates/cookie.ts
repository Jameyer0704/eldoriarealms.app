import { createHmac, timingSafeEqual } from "node:crypto"
import { AFFILIATE_COOKIE_NAME, ATTRIBUTION_WINDOW_SECONDS } from "@/lib/affiliates/constants"

export { AFFILIATE_COOKIE_NAME }

export interface AttributionCookiePayload {
  code: string
  campaign: string | null
  clickId: string
  iat: number
  exp: number
}

function b64url(buf: Buffer): string {
  return buf.toString("base64url")
}

function signPayload(json: string, pepper: string): string {
  return b64url(createHmac("sha256", pepper).update(`v1.${json}`).digest())
}

export function signAttributionCookie(payload: AttributionCookiePayload, pepper: string): string {
  const json = JSON.stringify(payload)
  const sig = signPayload(json, pepper)
  return `v1.${b64url(Buffer.from(json, "utf8"))}.${sig}`
}

export function verifyAttributionCookie(
  token: string,
  pepper: string,
  nowSec: number,
): AttributionCookiePayload | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3 || parts[0] !== "v1") return null
    const json = Buffer.from(parts[1], "base64url").toString("utf8")
    const expected = signPayload(json, pepper)
    const a = Buffer.from(expected)
    const b = Buffer.from(parts[2])
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
    const payload = JSON.parse(json) as AttributionCookiePayload
    if (typeof payload.code !== "string" || typeof payload.clickId !== "string") return null
    if (typeof payload.iat !== "number" || typeof payload.exp !== "number") return null
    if (nowSec >= payload.exp) return null
    if (payload.campaign !== null && typeof payload.campaign !== "string") return null
    return payload
  } catch {
    return null
  }
}

export function decideCookieWrite(input: {
  existingToken: string | null | undefined
  pepper: string
  now: number
  incomingCode: string
}): { set: boolean } {
  if (input.existingToken) {
    const existing = verifyAttributionCookie(input.existingToken, input.pepper, input.now)
    if (existing) return { set: false }
  }
  return { set: true }
}

export function buildNewAttributionCookie(
  input: { code: string; campaign: string | null; clickId: string; nowSec: number },
  pepper: string,
): string {
  const iat = input.nowSec
  const exp = iat + ATTRIBUTION_WINDOW_SECONDS
  return signAttributionCookie(
    { code: input.code, campaign: input.campaign, clickId: input.clickId, iat, exp },
    pepper,
  )
}