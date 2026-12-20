import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("boss UI markup", () => {
  it("uses 44px targets and art fallback", () => {
    const css = read("components/bosses/bosses.module.css")
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/min-width:\s*44px/)
    const card = read("components/bosses/boss-encounter-card.tsx")
    expect(card).toMatch(/onError/)
    expect(card).toMatch(/bossKeyartMobilePath/)
    expect(card).toMatch(/bossSpriteFallbackChain/)
    expect(read("components/bosses/bosses.module.css")).toMatch(/\.keyart/)
    expect(read("components/bosses/bosses.module.css")).toMatch(/\.sprite/)
    expect(read("components/bosses/boss-telegraph.tsx")).toMatch(/boss-telegraph/)
  })
})