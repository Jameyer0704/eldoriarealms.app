import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { directorReferralUrl } from "@/lib/affiliates/director-links"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("director links", () => {
  it("builds the public /r path", () => {
    expect(directorReferralUrl("https://eldoria.example", "camp01")).toBe(
      "https://eldoria.example/r/camp01",
    )
  })

  it("campaign click route hashes IP and never inserts raw ip", () => {
    const route = read("app/r/[code]/route.ts")
    expect(route).toMatch(/hashAffiliateSignal\("ip"/)
    expect(route).toMatch(/affiliateCampaignClicks/)
    expect(route).toMatch(/ipHash/)
    expect(route).not.toMatch(/ip:\s*ip[^H]|insert\([^)]*ip[^_]/i)
    expect(route).not.toMatch(/x-forwarded-for/)
  })

  it("attribution falls through from affiliate code to campaign code", () => {
    const attribution = read("lib/affiliates/attribution.ts")
    expect(attribution).toMatch(/affiliateCampaignLinks/)
    expect(attribution).toMatch(/affiliates\.code/)
  })
})

describe("migration sequence", () => {
  it("has 025 signup legal then 026 affiliate", () => {
    const scripts = fs
      .readdirSync(path.join(process.cwd(), "scripts"))
      .filter((f) => /^\d{3}_.+\.sql$/.test(f))
      .sort()
    const idx25 = scripts.indexOf("025_signup_legal_checkbox.sql")
    const idx26 = scripts.indexOf("026_affiliate.sql")
    expect(idx25).toBeGreaterThan(-1)
    expect(idx26).toBe(idx25 + 1)
  })
})