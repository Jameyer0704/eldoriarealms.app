import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("homepage lobby redesign", () => {
  it("puts the start card on screen 1 and widens the page", () => {
    const lobby = read("components/game-lobby.tsx")
    const start = lobby.indexOf('id="start-adventure-heading"')
    const play = lobby.indexOf("Play Free")
    const library = lobby.indexOf("<CampaignLibrary")
    const preview = lobby.indexOf("<SampleTurnPreview")
    const gallery = lobby.indexOf("<ScenarioGallery")
    expect(start).toBeGreaterThan(-1)
    expect(play).toBeGreaterThan(start)
    expect(library).toBeGreaterThan(play)
    expect(preview).toBeGreaterThan(play)
    expect(gallery).toBeGreaterThan(preview)

    expect(lobby).toMatch(/max-w-5xl/)
    expect(lobby).toMatch(/max-w-xl/)
    expect(lobby).toMatch(/md:grid-cols-2/)
    expect(lobby).toMatch(/id="lobby-player-name"/)
    expect(lobby).toMatch(/min-h-\[44px\]/)
    expect(lobby).toMatch(/text-base md:text-base/)
    expect(lobby).toMatch(/variant="pills"/)
    expect(lobby).toMatch(/Start Your Adventure/)
    expect(lobby).toMatch(/No account needed/)
    expect(lobby).toMatch(/FREE_DAILY_AI_TURNS\} free turns daily/)
    expect(lobby).toMatch(/href="\/worlds"/)
    expect(lobby).toMatch(/href="\/pricing"/)
    expect(lobby).toMatch(/hasAdventures[\s\S]{0,120}<CampaignLibrary/)
    expect(lobby).toMatch(/coachNonce > 0[\s\S]{0,80}<Onboarding/)
    const librarySrc = read("components/game/campaign-library.tsx")
    expect(librarySrc).toMatch(/variant === "lobby" && cards\.length === 0/)
    expect(librarySrc).toMatch(/return null/)
    expect(librarySrc).toMatch(/href="\/adventures"/)
    expect(librarySrc).toMatch(/variant === "library" && cards\.length === 0/)
    expect(read("components/auth/account-menu.tsx")).toMatch(/min-h-11/)
    expect(lobby).toMatch(/sizes="100vw"/)
    expect(lobby).toMatch(/priority/)
    expect(lobby).not.toMatch(/className="[^"]*\bcorners\b/)
    expect(lobby).not.toMatch(/\breveal\b/)
    expect(lobby).not.toMatch(/No adventures yet/)
    expect(lobby).not.toMatch(/max-w-lg/)
    expect(lobby).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)

    const gallerySrc = read("components/game/scenario-gallery.tsx")
    expect(gallerySrc).toMatch(/grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3/)
    expect(gallerySrc).toMatch(/line-clamp-2/)

    const home = read("components/home-page-client.tsx")
    expect(home).toMatch(/max-w-5xl/)
    expect(home).not.toMatch(/max-w-lg/)

    const warning = read("components/content-warning.tsx")
    expect(warning).not.toMatch(/\breveal\b/)
    const install = read("components/pwa/ios-install-prompt.tsx")
    expect(install).not.toMatch(/\breveal\b/)
  })
})