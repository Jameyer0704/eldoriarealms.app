import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("story moment share markup", () => {
  it("shares a 1080 by 1350 png from a narration turn only when the session allows it", () => {
    const share = read("components/game/story-moment-share.tsx")
    expect(share).toMatch(/Share/)
    expect(share).toMatch(/Download PNG/)
    expect(share).toMatch(/min-h-11/)
    expect(share).toMatch(/text-base/)
    expect(share).toMatch(/max-h-\[100dvh\]/)
    expect(share).toMatch(/overflow-x-hidden/)
    expect(share).toMatch(/w-full h-auto max-w-full/)
    expect(share).toMatch(/storyMomentSvg/)
    expect(share).toMatch(/STORY_MOMENT_WIDTH/)
    expect(share).toMatch(/STORY_MOMENT_HEIGHT/)
    expect(share).toMatch(/navigator\.share/)
    expect(share).toMatch(/canShare/)
    expect(share).toMatch(/files:/)
    expect(share).toMatch(/STORY_MOMENT_FILE/)
    expect(share).toMatch(/AbortError/)
    expect(share).toMatch(/Story card saved/)
    expect(share).toMatch(/Couldn't build the card/)
    expect(share).toMatch(/isMatureSession/)
    expect(share).toMatch(/buildStoryMomentCard/)
    expect(share).not.toMatch(/<img[^>]+width=\{?1080/)
    expect(share).not.toMatch(/foreignObject|generateText|from "@\/lib\/db"|localStorage/)

    const panel = read("components/hud/narration-panel.tsx")
    expect(panel).toMatch(/allowStoryShare/)
    expect(panel).toMatch(/StoryMomentShare/)
    expect(panel.indexOf("allowStoryShare")).toBeLessThan(panel.indexOf("<StoryMomentShare"))
    expect(panel).toMatch(/isMatureSession:\s*false/)
    expect(panel).toMatch(/TURN_REACTION_LABELS/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/allowStoryShare=\{initialSession\.content_mode !== "mature" && !nsfwMode\}/)
    expect(board).toMatch(/worldName=\{heroCard\.realmTitle\}/)
  })
})