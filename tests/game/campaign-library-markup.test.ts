import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("campaign library markup", () => {
  it("is an iPhone list with resume, rename, export, and archive", () => {
    const src = read("components/game/campaign-library.tsx")
    expect(src).toMatch(/My Adventures/)
    expect(src).toMatch(/Resume/)
    expect(src).toMatch(/min-h-12/)
    expect(src).toMatch(/Story book/)
    expect(src).toMatch(/\/api\/game\//)
    expect(src).toMatch(/\/export/)
    expect(src).toMatch(/Archive/)
    expect(src).toMatch(/Restore/)
    expect(src).toMatch(/Archived/)
    expect(src).toMatch(/aria-pressed/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).not.toMatch(/position:\s*fixed/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/lookVibe|formatAppearanceForPrompt|dangerouslySetInnerHTML/)
  })
})