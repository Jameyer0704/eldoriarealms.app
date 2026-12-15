import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("daily chronicle card", () => {
  it("is a text card with a 48px play button and no image", () => {
    const card = read("components/game/daily-chronicle-card.tsx")
    expect(card).toMatch(/Play Today's Chronicle/)
    expect(card).toMatch(/Opening your book…/)
    expect(card).toMatch(/min-h-12/)
    expect(card).toMatch(/h-12/)
    expect(card).toMatch(/text-base/)
    expect(card).toMatch(/aria-label="Daily Chronicle"/)
    expect(card).toMatch(/Daily Chronicle/)
    expect(card).not.toMatch(/CachedArtImage|next\/image|<img|Image /)
    expect(card).not.toMatch(/alt=/)
    expect(card).not.toMatch(/mature|nsfw|21\+/i)
    expect(card).toMatch(/min-w-0/)
    expect(card).toMatch(/break-words/)
  })

  it("starts the featured seed from the lobby without a scenario id or a model call", () => {
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/DailyChronicleCard/)
    expect(lobby).toMatch(/chronicleSeed\(/)
    expect(lobby).toMatch(
      /createGameWithEmptyPlayer\(\s*view\.title,\s*true,\s*false,\s*difficulty,\s*undefined,\s*chronicleSeed\(view\),?\s*\)/,
    )
    expect(lobby).not.toMatch(/playerName\.trim/)
    expect(lobby).not.toMatch(/generateText|streamGameStoryOpening|initializeGameStory/)
    const home = read("components/home-page-client.tsx")
    expect(home).toMatch(/chronicle=\{chronicle\}/)
    const page = read("app/page.tsx")
    expect(page).toMatch(/chronicleForInstant\(new Date\(\)\)/)
    expect(page).toMatch(/chronicle=\{chronicle\}/)
  })
})