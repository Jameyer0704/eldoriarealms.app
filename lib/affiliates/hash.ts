import { createHmac } from "node:crypto"

export type AffiliateHashKind = "ip" | "ua" | "device"

export function hashAffiliateSignal(kind: AffiliateHashKind, value: string, pepper: string): string {
  if (!pepper) throw new Error("pepper required for affiliate hashing")
  return createHmac("sha256", pepper).update(`${kind}:${value}`).digest("hex")
}

export function deviceHashFromIpUa(ip: string, ua: string, pepper: string): string {
  return hashAffiliateSignal("device", `${ip}\n${ua}`, pepper)
}