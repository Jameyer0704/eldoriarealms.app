import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { resolveStageEnemyPortrait, resolveStagePortrait } from "@/lib/art/stage-portraits"

const publicRoot = join(process.cwd(), "public")

function diskHas(src: string | null) {
  expect(src).toBeTruthy()
  expect(existsSync(join(publicRoot, src!.replace(/^\//, "")))).toBe(true)
}

describe("scene stage portraits", () => {
  it("resolves Nerissa from cartoon art, including moods", () => {
    const warm = resolveStagePortrait("nerissa-solis", "warm")
    expect(warm.src).toBe("/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp")
    diskHas(warm.src)
    diskHas(resolveStagePortrait("nerissa_tide", "hurt").src)
  })

  it("uses painted art for cast members without cartoon moods", () => {
    const kael = resolveStagePortrait("kael_rivervale", "warm")
    expect(kael.family).toBe("painted")
    expect(kael.src).toBe("/images/eldoria/portraits/portrait-kael-thornmantle-neutral.webp")
    expect(kael.fallbackMood).toBe(true)
    diskHas(kael.src)
  })

  it("never returns a missing portrait path", () => {
    for (const id of ["orren-vale", "ysra_venn", "miri_lark", "cael_maren", "sable-marr"]) {
      for (const mood of ["neutral", "warm", "guarded", "hurt"] as const) {
        diskHas(resolveStagePortrait(id, mood).src)
      }
    }
  })

  it("returns a monogram fallback instead of a URL for unknown or blocked speakers", () => {
    expect(resolveStagePortrait("the stranger").src).toBeNull()
    expect(resolveStagePortrait("unknown-npc-xyz").src).toBeNull()
    expect(resolveStagePortrait("she").src).toBeNull()
  })

  it("resolves enemy keyart and falls back to a shipped boss plate", () => {
    diskHas(resolveStageEnemyPortrait("korr").src)
    diskHas(resolveStageEnemyPortrait("not-a-boss").src)
    expect(resolveStageEnemyPortrait("not-a-boss").src).toContain("boss-korr-keyart")
  })
})
