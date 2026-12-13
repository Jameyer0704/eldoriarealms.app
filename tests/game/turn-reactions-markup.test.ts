import { describe, expect, it } from "vitest"
import fs from "node:fs"

const banned = /mature|adult|nsfw|18\+|21\+|erotica|spicy/i

describe("turn reaction markup", () => {
  it("keeps the bar accessible and PG-13", () => {
    const bar = fs.readFileSync("components/hud/turn-reaction-bar.tsx", "utf8")
    expect(bar).toMatch(/min-h-\[44px\]/)
    expect(bar).toMatch(/min-w-\[44px\]/)
    expect(bar).toMatch(/text-base/)
    expect(bar).toMatch(/aria-pressed/)
    expect(bar).toMatch(/flex-wrap/)
    expect(bar).toMatch(/overflow-x-hidden/)
    expect(bar).toContain("TURN_REACTION_LABELS")
    const labels = fs.readFileSync("lib/game/turn-reactions.ts", "utf8")
    expect(labels).toContain("Favorite")
    expect(labels).toContain("Plot twist")
    expect(labels).toContain("Hilarious")
    expect(labels).toContain("Chills")
    expect(bar).toMatch(/onChange\(previous\)/)
    expect(bar).not.toMatch(/dangerouslySetInnerHTML/)
    expect(bar).not.toMatch(/@\/components\/ui\/button/)
    expect(bar).not.toMatch(/@\/components\/ui\/input/)
    expect(bar).not.toMatch(banned)
  })

  it("wires narration, journal, search, and timeline", () => {
    const narration = fs.readFileSync("components/hud/narration-panel.tsx", "utf8")
    expect(narration).toMatch(/data-message-id=\{event\.id\}/)
    expect(narration).toContain("TurnReactionBar")
    const journal = fs.readFileSync("components/hud/journal-panel.tsx", "utf8")
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toContain("showReactedFilter")
    const search = fs.readFileSync("components/game/transcript-search-panel.tsx", "utf8")
    expect(search).toContain("Reacted")
    const timeline = fs.readFileSync("components/hud/chapter-timeline.tsx", "utf8")
    expect(timeline).toContain("chapter.reactions")
    expect(timeline).toMatch(/min-h-\[44px\]/)
    expect(fs.readFileSync("lib/ai/dm-context.ts", "utf8")).not.toMatch(/turnReactions/)
  })
})