import { describe, expect, it } from "vitest"
import {
  getSpritesV1Anims,
  getSpritesV1Textures,
  spritesV1CharacterForNpc,
  spritesV1SheetUrl,
} from "@/lib/world2d/sprites-v1"
import { getWorldManifest, tilesetImageUrl } from "@/lib/world2d/tile-manifest"

describe("sprites-v1.1 manifest", () => {
  it("defines 56 animations and seven character sheets", () => {
    expect(getSpritesV1Anims()).toHaveLength(56)
    expect(Object.keys(getSpritesV1Textures())).toEqual([
      "player",
      "mira",
      "doran",
      "selene",
      "npc-gran-hesk",
      "npc-prior-aldrin",
      "npc-seraphine-dumont",
    ])
  })

  it("loads walk-v2 sheets and keeps idle sheets in sprites-v1", () => {
    const textures = getSpritesV1Textures()
    expect(textures.player?.walk.file).toBe("player-walk-v2.png")
    expect(spritesV1SheetUrl(textures.player!.walk.file)).toBe("/world/sprites/v1.1/player-walk-v2.png")
    expect(spritesV1SheetUrl(textures.player!.idle.file)).toBe("/world/sprites/v1/player-idle.png")
    expect(spritesV1SheetUrl(textures["npc-gran-hesk"]!.idle.file)).toBe(
      "/world/sprites/v1.1/npc-gran-hesk-idle.png",
    )
  })

  it("maps harbor and rivervale npc ids to Lyra character keys", () => {
    expect(spritesV1CharacterForNpc("ysra-venn")).toBe("mira")
    expect(spritesV1CharacterForNpc("orren_vale")).toBe("doran")
    expect(spritesV1CharacterForNpc("nerissa-tide")).toBe("selene")
    expect(spritesV1CharacterForNpc("gran-hesk")).toBe("npc-gran-hesk")
    expect(spritesV1CharacterForNpc("prior_aldrin")).toBe("npc-prior-aldrin")
    expect(spritesV1CharacterForNpc("seraphine-dumont")).toBe("npc-seraphine-dumont")
    expect(spritesV1CharacterForNpc("corwin-tamsell")).toBeNull()
  })

  it("points the manifest at the v1.4 tileset pack and walk-v2 player sheet", () => {
    const manifest = getWorldManifest()
    expect(manifest.tilesets.water).toContain("v1.4/rivervale-harbor/water.tsj")
    expect(manifest.tilesets["shore-v1.5-1"]).toBe("/world/tilesets/v1.5/rivervale-harbor/shore-v1.5-1.tsj")
    expect(manifest.tilesets["terrain-rivervale-append"]).toContain("terrain-rivervale-append.tsj")
    expect(tilesetImageUrl(manifest.tilesets.water)).toMatch(/water\.png$/)
    expect(manifest.sprites.player).toBe("/world/sprites/v1.1/player-walk-v2.png")
  })
})
