import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("layout fonts (stream H)", () => {
  it("loads Cormorant Garamond, Plus Jakarta Sans, and JetBrains Mono", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/Cormorant_Garamond/)
    expect(layout).toMatch(/Plus_Jakarta_Sans/)
    expect(layout).toMatch(/JetBrains_Mono/)
    expect(layout).toMatch(/--font-cormorant/)
    expect(layout).toMatch(/--font-jakarta/)
    expect(layout).toMatch(/--font-jetbrains/)
    expect(layout).toMatch(/Cinzel/)
    expect(layout).toMatch(/Crimson_Text/)
    expect(layout).toMatch(/--font-cinzel/)
    expect(layout).toMatch(/--font-crimson/)
    expect(layout).toMatch(/display:\s*"swap"/)
    expect(layout).toMatch(/AnalyticsGate/)
    expect(layout).toMatch(/CookieBanner/)
    const css = read("app/globals.css")
    expect(css).toMatch(/Cormorant Garamond/)
    expect(css).toMatch(/Plus Jakarta Sans/)
    expect(css).toMatch(/JetBrains Mono/)
    expect(css).toMatch(/--font-cormorant/)
    expect(css).toMatch(/--font-jakarta/)
    expect(css).toMatch(/--font-jetbrains/)
  })
})