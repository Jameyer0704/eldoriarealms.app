import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  bossArtPath,
  bossKeyartMobilePath,
  resolveBossSpritePath,
} from "@/lib/game/bosses"

describe("boss art paths", () => {
  it("resolves mobile keyart and sprite variants", () => {
    expect(bossKeyartMobilePath("malcor")).toBe(
      "/assets/cartoon/bosses/boss-malcor-keyart-mobile.webp",
    )
    expect(resolveBossSpritePath("vane", 1, false)).toBe(
      "/assets/cartoon/bosses/boss-vane-sprite.webp",
    )
    expect(resolveBossSpritePath("vane", 2, false)).toBe(
      "/assets/cartoon/bosses/boss-vane-phase2.webp",
    )
    expect(resolveBossSpritePath("vane", 1, true)).toBe(
      "/assets/cartoon/bosses/boss-vane-attack.webp",
    )
  })

  it("ships webp assets for all six bosses (no hollow crown)", () => {
    const dir = path.join(process.cwd(), "public/assets/cartoon/bosses")
    for (const slug of ["vane", "malcor", "korr", "sola", "sylphira", "vespera"]) {
      expect(fs.existsSync(path.join(dir, `boss-${slug}-keyart-mobile.webp`))).toBe(true)
      expect(fs.existsSync(path.join(dir, `boss-${slug}-sprite.webp`))).toBe(true)
    }
    expect(fs.existsSync(path.join(dir, "boss-hollow-crown-warden-keyart.webp"))).toBe(false)
  })
})