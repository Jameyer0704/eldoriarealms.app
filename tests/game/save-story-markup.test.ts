import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("save story banner markup", () => {
  it("is an in-flow 44px prompt with the locked copy", () => {
    const src = read("components/game/save-story-banner.tsx")
    expect(src).toMatch(/Save your story/)
    expect(src).toMatch(/Continue with Google \/ Sign Up/)
    expect(src).toMatch(/I already have an account/)
    expect(src).toMatch(/Dismiss save reminder/)
    expect(src).toMatch(/min-h-12/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/eldoria_save_story_dismissed:/)
    expect(src).toMatch(/saveStorySignupHref/)
    expect(src).not.toMatch(/position:\s*fixed|fixed inset|mature|nsfw|21\+/i)
    expect(src).not.toMatch(/<img|CachedArtImage|prompt/i)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/SaveStoryBanner/)
    expect(board).toMatch(/shouldShowSaveStoryBanner/)
    expect(board).toMatch(/countPlayerActions/)
  })
})