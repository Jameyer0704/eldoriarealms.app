import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("narration bookmark button", () => {
  it("is a 44px pressed toggle on story pages only", () => {
    const button = read("components/hud/story-bookmark-button.tsx")
    expect(button).toMatch(/min-h-11 min-w-11/)
    expect(button).toMatch(/aria-pressed=\{saved\}/)
    expect(button).toMatch(/aria-label=\{saved \? "Remove bookmark" : "Save bookmark"\}/)
    expect(button).toMatch(/toggleStoryBookmark/)
    expect(button).toMatch(/playSfx\("bookmark"/)
    expect(button).not.toMatch(/mature|nsfw|21\+/i)
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/StoryBookmarkButton/)
    const narrationBlock = narration.slice(
      narration.indexOf("event_type === \"narration\"") === -1
        ? narration.indexOf("isNarration &&")
        : narration.indexOf("{isNarration && ("),
    )
    expect(narrationBlock).toMatch(/StoryBookmarkButton/)
  })
})