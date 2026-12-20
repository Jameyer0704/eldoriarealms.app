import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("branded not-found and landing play CTAs", () => {
  it("ships a parchment not-found page with noindex and Back to Eldoria", () => {
    const page = read("app/not-found.tsx")
    const css = read("app/not-found.module.css")
    expect(page).toMatch(/robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/)
    expect(page).toMatch(/Back to Eldoria/)
    expect(page).toMatch(/href="\/"/)
    expect(css).toMatch(/--el-parchment/)
    expect(css).toMatch(/--el-gold/)
    expect(read("app/globals.css")).toMatch(/--el-parchment:/)
  })

  it("puts a Play Eldoria CTA on world lore pages and play landings", () => {
    const world = read("app/world/[slug]/page.tsx")
    const play = read("components/marketing/play-landing.tsx")
    const lore = read("components/marketing/lore-article.tsx")
    expect(world).toMatch(/primaryLabel=\{isRegion \? undefined : "Play Eldoria"\}/)
    expect(world).toMatch(/primaryHref=\{isRegion \? undefined : "\/"\}/)
    expect(world).toMatch(/primaryLabel="Play Eldoria"/)
    expect(lore).toMatch(/Play Eldoria/)
    expect(play).toMatch(/primaryLabel = "Play Eldoria"/)
    expect(play).toMatch(/primaryHref = signedIn \? playPath : playPath/)
    expect(play).toMatch(/const playPath = "\/"/)
  })
})
