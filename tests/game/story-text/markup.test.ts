import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

const storyTextSources = [
  "components/story-text/story-beat-view.tsx",
  "components/story-text/story-choice-deck.tsx",
  "components/story-text/story-detail.tsx",
  "components/story-text/text-area-preview.tsx",
]

describe("story-text markup and copy", () => {
  it("uses required copy and avoids narration-panel imports", () => {
    for (const rel of storyTextSources) {
      const src = read(rel)
      expect(src).not.toMatch(/narration-panel/)
      expect(src).not.toMatch(/mature|nsfw|18\+|21\+/i)
    }
    expect(read("components/story-text/story-detail.tsx")).toMatch(/Show more/)
    expect(read("components/story-text/story-detail.tsx")).toMatch(/Show less/)
    expect(read("components/story-text/story-choice-deck.tsx")).toMatch(/What do you do\?/)
    expect(read("components/story-text/story-choice-deck.tsx")).toMatch(/More choices/)
  })

  it("meets tap targets and prevents horizontal overflow", () => {
    const css = read("components/story-text/story-text.module.css")
    expect(css).toMatch(/min-height:\s*52px/)
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/overflow-x:\s*hidden/)
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
  })
})