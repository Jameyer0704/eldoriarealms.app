import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("guest landing showcase layout", () => {
  it("frames the harbor art and sets the display headline without rewriting copy", () => {
    const lobby = read("components/game-lobby.tsx")
    const css = read("components/marketing/tide-cover.module.css")

    expect(lobby).toMatch(/styles\.showcase/)
    expect(lobby).toContain("One world. <em>Your story.</em>")
    expect(lobby).toContain("Play Eldoria")
    expect(lobby).toContain("Guests get {guestTurnCountLabel()} after a quick 13+ confirmation")
    expect(lobby).not.toContain("Guests get 4 turns")
    expect(lobby).not.toContain("Choose a Hero First")
    expect(lobby).not.toContain("Harbor Docks · Midnight")

    expect(css).toMatch(/\.showcase \.title[\s\S]*font-size:\s*64px/)
    expect(css).toMatch(/\.showcase \.title[\s\S]*font-size:\s*40px/)
    expect(read("components/landing/cartoon-hero-paths.ts")).toMatch(/location-harbor-docks-night/)
    expect(read("components/landing/cartoon-hero-paths.ts")).not.toMatch(/hero-eldoria-title/)
    expect(css).toMatch(/\.showcase \.plate[\s\S]*height:\s*210px/)
    expect(css).toMatch(/grid-template-areas:[\s\S]*"copy art"/)
    expect(css).toMatch(/grid-template-areas:[\s\S]*"art"[\s\S]*"copy"/)
    expect(read("components/landing/landing-fonts.ts")).toMatch(/Fraunces/)
    expect(read("components/landing/landing-fonts.ts")).toMatch(/Outfit/)
    expect(read("app/layout.tsx")).toMatch(/Cormorant_Garamond/)
  })
})
