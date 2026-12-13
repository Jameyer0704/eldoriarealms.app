import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("quote share card", () => {
  it("shares text or keeps the page private, with no image and no mature wording", () => {
    const card = read("components/growth/quote-share-card.tsx")
    expect(card).toMatch(/quoteShareState/)
    expect(card).toMatch(/QUOTE_PRIVATE_NOTE/)
    expect(card).toMatch(/getMyPlayerInvite/)
    expect(card).toMatch(/getKeepsakeShareTarget/)
    expect(card).toMatch(/navigator\.share/)
    expect(card).toMatch(/navigator\.clipboard\.writeText/)
    expect(card).toMatch(/min-h-11/)
    expect(card).toMatch(/pb-\[max\(1rem,env\(safe-area-inset-bottom\)\)\]/)
    expect(card).not.toMatch(/<img|<Image|canvas|lookVibe|formatGenderForPortrait|formatAppearance/)
    expect(card).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("adds a Saved tab without a fifth drawer tab", () => {
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Saved/)
    expect(journal).toMatch(/QuoteShareCard/)
    const drawer = read("components/game/mobile-drawer-content.tsx")
    expect(drawer).toMatch(/onBookmarksChange/)
    expect(drawer).not.toMatch(/value="saved"|TabsTrigger value="bookmarks"/)
    expect(read("components/game/game-sidebar.tsx")).toMatch(/onBookmarksChange/)
  })
})