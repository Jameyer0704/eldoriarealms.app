import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("batch 08 landing polish", () => {
  it("ships cartoon hero paths and entrance hooks in the lobby", () => {
    expect(read("components/landing/cartoon-hero-paths.ts")).toMatch(/location-harbor-docks-night/)
    expect(read("components/landing/landing-hero.tsx")).toMatch(/LandingHero/)
    expect(read("components/game-lobby.tsx")).toMatch(/LandingHero/)
    expect(read("components/landing/landing-hero.module.css")).toMatch(/prefers-reduced-motion/)
    expect(read("components/landing/landing-hero.module.css")).toMatch(/420ms/)
  })

  it("defines engagement surfaces with motion and tap targets", () => {
    expect(read("components/landing/engagement.module.css")).toMatch(/dailyChip[\s\S]*min-height: 44px/)
    expect(read("components/landing/engagement.module.css")).toMatch(/min-height: 44px/)
    expect(read("components/landing/cliffhanger-continue-card.tsx")).toMatch(/CliffhangerContinueCard/)
    expect(read("components/game-lobby.tsx")).toMatch(/DailyStreakChip/)
    expect(read("components/game-lobby.tsx")).toMatch(/CliffhangerContinueCard/)
    expect(read("components/landing/collectibles-gallery.tsx")).toMatch(/CollectiblesGallery/)
    expect(read("components/landing/romance-milestone-card.tsx")).toMatch(/RomanceMilestoneCard/)
  })

  it("anchors play-first CTA in the mobile bottom zone", () => {
    expect(read("components/landing/landing-mobile.module.css")).toMatch(/justify-content: flex-end/)
    expect(read("components/game-lobby.tsx")).toMatch(/playFirstCover/)
  })
})