import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("landing fonts and headline cluster", () => {
  it("loads Cinzel and Crimson Text through next/font with swap", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/from "next\/font\/google"/)
    expect(layout).toMatch(/Cinzel\(/)
    expect(layout).toMatch(/Crimson_Text\(/)
    expect(layout).toMatch(/variable:\s*"--font-cinzel"/)
    expect(layout).toMatch(/variable:\s*"--font-crimson"/)
    expect(layout.match(/display:\s*"swap"/g)?.length).toBeGreaterThanOrEqual(5)
    expect(layout).toMatch(/adjustFontFallback:\s*true/)
    expect(layout).toMatch(/preload:\s*true/)
  })

  it("uses the landing fonts and a fluid H1 size on the cover", () => {
    const css = read("components/marketing/tide-cover.module.css")
    expect(css).toMatch(/--font-cinzel/)
    expect(css).toMatch(/--font-crimson/)
    expect(css).toMatch(/\.title \{[\s\S]*font-size:\s*clamp\(/)
    expect(css).toMatch(/@media screen and \(max-width: 50rem\) \{[\s\S]*\.title \{[\s\S]*font-size:\s*clamp\(/)
    expect(read("components/marketing/landing-home.module.css")).toMatch(/--font-crimson/)
    expect(read("app/page.tsx")).toMatch(/landing-home\.module\.css/)
  })
})
