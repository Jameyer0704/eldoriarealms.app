import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("explore stage markup", () => {
  it("includes stage, avatar, and 44px tap targets in CSS", () => {
    const css = read("components/explore/explore.module.css")
    expect(css).toMatch(/\.exploreStage/)
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/min-width:\s*44px/)
    expect(css).toMatch(/prefers-reduced-motion/)

    const stage = read("components/explore/explore-stage.tsx")
    expect(stage).not.toMatch(/placeholder/i)
    expect(stage).toMatch(/ExploreStage/)
    expect(stage).toMatch(/ExploreAvatar/)
    expect(stage).toMatch(/Explore\s*\/\s*Read|Explore[\s\S]*Read/)
    expect(stage).toMatch(/Reading \$\{placeTitle\}/)
    expect(stage).toMatch(/Exploring \$\{placeTitle\}/)
    expect(stage).toMatch(/composerFocused/)

    const avatar = read("components/explore/explore-avatar.tsx")
    expect(avatar).toMatch(/explore-avatar/)
  })
})