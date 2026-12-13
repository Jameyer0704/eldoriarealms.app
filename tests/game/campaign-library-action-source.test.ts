import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("campaign library actions", () => {
  it("is owner-locked, stamps memory, and does not delete rows or change status", () => {
    const src = read("app/actions/campaign-library-actions.ts")
    expect(src).toMatch(/"use server"/)
    expect(src).toMatch(/for\("update"\)/)
    expect(src).toMatch(/owner_user_id/)
    expect(src).toMatch(/stampArchivedAt/)
    expect(src).toMatch(/clearArchivedAt/)
    expect(src).toMatch(/sanitizeCampaignTitle/)
    expect(src).toMatch(/checkRateLimit\(`campaign-lib:\$\{userId\}`/)
    expect(src).toMatch(/limit: 30/)
    expect(src).toMatch(/gameEvents\.event_type,\s*"player_action"/)
    expect(src).not.toMatch(/status:\s*"archived"/)
    expect(src).not.toMatch(/\.delete\(/)
    expect(src).not.toMatch(/ai_audit_log|aiAuditLog|gameEngineOutputs|moderation_report/)
    expect(src).not.toMatch(/grantCredits|generateText|maybeGrantPlayerReferralOnFirstTurn/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})