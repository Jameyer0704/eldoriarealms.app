import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("continue card markup", () => {
  it("is a 48px tap with the hero's name as alt text", () => {
    const text = read("components/game/continue-adventure-card.tsx")
    expect(text).toMatch(/min-h-12/)
    expect(text).toMatch(/Continue this tale/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/alt=\{view\.characterName\}/)
    expect(text).not.toMatch(/formatGenderForPortrait|lookVibe|clearly 21\+|mature|nsfw/i)
  })
})