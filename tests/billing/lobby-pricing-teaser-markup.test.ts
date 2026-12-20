import React from "react"
import { describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import type { LobbyPlanTeaserRow } from "@/lib/billing/plans"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
  }: {
    href: string
    children?: React.ReactNode
    onClick?: () => void
  }) => React.createElement("a", { href, onClick }, children),
}))

vi.mock("@/lib/growth/funnel-client", () => ({ trackFunnel: vi.fn() }))

vi.mock("@/components/ui/button", () => ({
  Button: ({ asChild, children }: { asChild?: boolean; children?: React.ReactNode }) =>
    asChild ? children : React.createElement("button", null, children),
}))

import { LobbyPricingTeaser } from "@/components/marketing/lobby-pricing-teaser"

const LEGACY_CHIP_AMOUNTS = ["$22/mo", "$45/mo", "$72/mo"] as const

function renderTeaser(plans: LobbyPlanTeaserRow[]) {
  return renderToStaticMarkup(React.createElement(LobbyPricingTeaser, { plans }))
}

function expectNoLegacyAmounts(html: string) {
  for (const legacy of LEGACY_CHIP_AMOUNTS) {
    expect(html).not.toContain(legacy)
  }
}

describe("LobbyPricingTeaser rendered markup", () => {
  it("shows synthetic plan prices from props in chip markup", () => {
    const plans: LobbyPlanTeaserRow[] = [
      { id: "basic", name: "Test Alpha", priceUsd: 1.23, featured: false },
      { id: "medium", name: "Test Beta", priceUsd: 4.56, featured: true },
    ]
    const html = renderTeaser(plans)
    expect(html).toContain("Test Alpha · from $1.23/mo")
    expect(html).toContain("Test Beta · from $4.56/mo")
    expect(html).toContain('href="/pricing#plan-medium"')
    expect(html).toContain("See Test Beta")
    expectNoLegacyAmounts(html)
  })

  it("renders null and undefined priceUsd as empty amounts in chips (not legacy catalog amounts)", () => {
    const plans: LobbyPlanTeaserRow[] = [
      { id: "basic", name: "Null Tier", priceUsd: null as unknown as number, featured: false },
      { id: "medium", name: "Undef Tier", priceUsd: undefined as unknown as number, featured: true },
    ]
    const html = renderTeaser(plans)
    expect(html).toContain("Null Tier · from $/mo")
    expect(html).toContain("Undef Tier · from $/mo")
    expectNoLegacyAmounts(html)
  })

  it("renders safely with an empty plans array", () => {
    const html = renderTeaser([])
    expect(html).toContain("Plans &amp; packs")
    expect(html).toContain("Romance at your own pace")
    expect(html).toContain('href="/pricing#plan-medium"')
    expect(html).toContain("See Hero")
    expect(html).toMatch(/Compare all plans/)
    expect(html).not.toMatch(/from \$[\d.]+\/mo/)
    expectNoLegacyAmounts(html)
  })

  it("renders only supplied tiers when the list is partial", () => {
    const plans: LobbyPlanTeaserRow[] = [
      { id: "advanced", name: "Solo Legend", priceUsd: 7.89, featured: false },
    ]
    const html = renderTeaser(plans)
    expect(html).toContain("Solo Legend · from $7.89/mo")
    expect(html).not.toContain("Test Alpha")
    expect(html).not.toContain("Adventurer")
    expect(html).not.toContain("Hero · from")
    expectNoLegacyAmounts(html)
  })
})