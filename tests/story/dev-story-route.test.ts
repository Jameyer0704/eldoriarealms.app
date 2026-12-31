import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("dev story demo route", () => {
  it("exists at app/dev/story/page.tsx with mock data", () => {
    const page = read("app/dev/story/page.tsx")
    const demo = read("app/dev/story/story-demo.tsx")
    expect(page + demo).toMatch(/StoryPlaySurface|StoryFeed/)
    expect(page + demo).toMatch(/Nerissa|Harbor/)
  })

  it("is gated to non-production or noindexed", () => {
    const page = read("app/dev/story/page.tsx")
    const gated = /NODE_ENV\s*===\s*[\"']production[\"']/.test(page) && /notFound\(/.test(page)
    const noindex = /robots:\s*\{\s*index:\s*false/.test(page)
    expect(gated || noindex).toBe(true)
  })

  it("does not mount Approach pills, Quick-glance, or a blocking tutorial modal", () => {
    const demo = read("app/dev/story/story-demo.tsx")
    const surface = read("components/story/story-play-surface.tsx")
    const blob = demo + surface
    expect(blob).not.toMatch(/ApproachPills/)
    expect(blob).not.toMatch(/QuickGlanceStrip/)
    expect(blob).not.toMatch(/FirstGameTutorial/)
    expect(blob).toMatch(/RulesDrawer/)
    expect(blob).toMatch(/TurnCounter/)
    expect(blob).toMatch(/StoryComposer/)
  })

  it("keeps a pinned composer layout for a 390px phone column", () => {
    const css = read("components/story/story.module.css")
    expect(css).toMatch(/100dvh|100svh/)
    expect(css).toMatch(/safe-area-inset-bottom/)
    expect(css).toMatch(/overflow:\s*hidden/)
    expect(read("components/story/story-play-surface.tsx")).toMatch(/scrollTop = node.scrollHeight/)
  })
})
