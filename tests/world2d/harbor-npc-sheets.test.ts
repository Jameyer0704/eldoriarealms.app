import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  exploreWorldSheetForNpc,
  HARBOR_WORLD2D_NPC_IDS,
  NEUTRAL_HUMANOID_SHEET,
} from "@/lib/world2d/models/characters/explore-world-sprites"
import { NPC_MARKER_TEXTURE } from "@/lib/world2d/sprites-v1"

const src = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("Harbor world2d NPC sheets", () => {
  it("binds every Harbor map NPC to an existing character sheet", () => {
    expect(HARBOR_WORLD2D_NPC_IDS).toEqual([
      "ysra-venn",
      "orren-vale",
      "miri-lark",
      "cael-maren",
      "mara",
      "corwin-tamsell",
      "nerissa-tide",
      "pell-ashby",
      "nyx-arden",
      "dame-ilsa-brennick",
    ])
    for (const npcId of HARBOR_WORLD2D_NPC_IDS) {
      const sheet = exploreWorldSheetForNpc(npcId)
      expect(sheet, npcId).toBeTruthy()
      expect(sheet).not.toBe(NEUTRAL_HUMANOID_SHEET)
    }
  })

  it("uses the neutral humanoid sheet when an NPC has no character art", () => {
    expect(exploreWorldSheetForNpc("isyra-vale")).toBe(NEUTRAL_HUMANOID_SHEET)
    expect(exploreWorldSheetForNpc("tomas-briar")).toBe(NEUTRAL_HUMANOID_SHEET)
  })

  it("spawns Harbor NPCs from sheets instead of the orange marker", () => {
    expect(src).toContain("spawnExploreWorldNpc")
    expect(src).toContain("queueExploreWorldSpriteLoads")
    expect(src).not.toMatch(/NPC_MARKER_TEXTURE/)
    expect(NPC_MARKER_TEXTURE).toBe("npc-marker")
  })
})
