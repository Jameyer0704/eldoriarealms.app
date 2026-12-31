import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("WS-3 story and composer scope", () => {
  it("exports self-contained story and composer entry points", () => {
    const story = read("components/story/index.ts")
    const composer = read("components/composer/index.ts")
    expect(story).toMatch(/StoryFeed/)
    expect(story).toMatch(/ChoiceCards/)
    expect(story).toMatch(/TurnCounter/)
    expect(story).toMatch(/RulesDrawer/)
    expect(composer).toMatch(/StoryComposer/)
  })

  it("does not import game-board, stage, or shell internals", () => {
    const files = [
      "components/story/story-feed.tsx",
      "components/story/choice-cards.tsx",
      "components/story/story-play-surface.tsx",
      "components/composer/story-composer.tsx",
    ]
    for (const file of files) {
      const source = read(file)
      expect(source).not.toMatch(/game-board/)
      expect(source).not.toMatch(/components\/scene/)
      expect(source).not.toMatch(/components\/shell/)
      expect(source).not.toMatch(/ApproachPills/)
      expect(source).not.toMatch(/QuickGlance/)
    }
  })
})
