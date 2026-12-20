import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("affiliate promo kit markup", () => {
  it("uses 44px native controls and does not call the network", () => {
    const card = read("components/affiliates/promo-kit-card.tsx")
    expect(card).toMatch(/min-h-\[44px\]/)
    expect(card).toMatch(/type="range"/)
    expect(card).toMatch(/text-base/)
    expect(card).toMatch(/AbortError/)
    expect(card).toMatch(/navigator\.share/)
    expect(card).toMatch(/Copied/)
    expect(card).toMatch(/clearTimeout/)
    expect(card).toMatch(/Illustrative estimate/)
    expect(card).toMatch(/Not a guarantee/)
    expect(card).toMatch(/DEFAULT_COMMISSION_RATE_BPS/)
    expect(card).toMatch(/overflow-x-hidden/)
    expect(card).toMatch(/whitespace-pre-wrap/)
    expect(card).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|md:text-sm|position:\s*fixed|\bfixed\b/)
    expect(card).not.toMatch(/@\/components\/ui\/(button|input)/)
    expect(card).not.toMatch(/fetch\(|\/api\/tts/)
    expect(card).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const kit = read("lib/affiliates/promo-kit.ts")
    expect(kit).not.toMatch(/fetch\(|\/api\/tts|stripe-prices|stripe-client/)
    expect(kit).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
  })

  it("mounts the kit only on the signed-in dashboard", () => {
    const portal = read("components/affiliates/portal.tsx")
    expect(portal).toMatch(/AFFILIATE_PROMO_DISCLOSURE/)
    expect(portal).not.toMatch(/const FTC_DISCLOSURE/)
    expect(portal).toMatch(/<PromoKitCard referralUrl=\{dash\.referralPath\} plans=\{plans\} \/>/)
    const applyStart = portal.indexOf("function ApplyView")
    const dashStart = portal.indexOf("function DashboardView")
    expect(applyStart).toBeGreaterThan(-1)
    expect(dashStart).toBeGreaterThan(applyStart)
    expect(portal.slice(applyStart, dashStart)).not.toMatch(/PromoKitCard/)
  })
})