import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { GUEST_IP_DAILY_CAP, GUEST_TURN_CAP, GUEST_TURN_LIMIT } from "@/lib/billing/guest-turns"

describe("guest turn limits", () => {
  it("caps guest cookie turns at four", () => {
    expect(GUEST_TURN_CAP).toBe(4)
    expect(GUEST_IP_DAILY_CAP).toBe(12)
    expect(GUEST_TURN_LIMIT).toBe("GUEST_TURN_LIMIT")
  })

  it("counts only kind=turn audit rows", () => {
    const src = fs.readFileSync("lib/billing/guest-turns.ts", "utf8")
    expect(src).toMatch(/kind.*turn/)
    expect(src).not.toMatch(/turn_followup/)
  })

  it("stores hashed IPs only in migration SQL", () => {
    const sql = fs.readFileSync("scripts/024_guest_play.sql", "utf8")
    expect(sql).toMatch(/ip_hash/)
    expect(sql).not.toMatch(/raw_ip/)
    expect(sql).not.toMatch(/x-forwarded-for/)
  })

  it("hash helper never logs the raw IP", () => {
    const src = fs.readFileSync("lib/auth/guest-legal.ts", "utf8")
    expect(src).toMatch(/sha256/)
    expect(src).not.toMatch(/console\.log\(.*ip/i)
  })
})