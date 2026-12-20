import { describe, expect, it } from "vitest"
import { getSpritesV1Anims, getSpritesV1Textures, spritesV1CharacterForNpc } from "@/lib/world2d/sprites-v1"
import { getWorldManifest, tilesetImageUrl } from "@/lib/world2d/tile-manifest"

describe("sprites-v1 manifest", () => {
  it("defines 32 animations and four character sheets", () => {
    expect(getSpritesV1Anims()).toHaveLength(32)
    expect(Object.keys(getSpritesV1Textures())).toEqual(["player", "mira", "doran", "selene"])
  })

  it("maps harbor npc ids to Lyra character keys", () => {
    expect(spritesV1CharacterForNpc("ysra-venn")).toBe("mira")
    expect(spritesV1CharacterForNpc("orren_vale")).toBe("doran")
    expect(spritesV1CharacterForNpc("nerissa-tide")).toBe("selene")
    expect(spritesV1CharacterForNpc("corwin-tamsell")).toBeNull()
  })

  it("keeps water tileset on manifest name with v1.2 png sibling", () => {
    const manifest = getWorldManifest()
    expect(manifest.tilesets.water).toContain("v1.1/rivervale-harbor/water.tsj")
    expect(tilesetImageUrl(manifest.tilesets.water)).toMatch(/water\.png$/)
    expect(manifest.sprites.player).toBe("/world/sprites/v1/player-walk.png")
  })
})