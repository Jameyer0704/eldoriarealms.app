import type Phaser from "phaser"

type AnimManagerLike = {
  exists: (key: string) => boolean
  create: (config: {
    key: string
    frames: Array<{ key: string; frame: number | string }>
    frameRate: number
    repeat: number
  }) => unknown
}
import {
  getSpritesV1Anims,
  getSpritesV1Textures,
  NPC_MARKER_TEXTURE,
  spritesV1SheetUrl,
  WORLD_UI_ATLAS_JSON,
  WORLD_UI_ATLAS_KEY,
  WORLD_UI_ATLAS_PNG,
} from "@/lib/world2d/sprites-v1"
import { WALK_FRAME_HEIGHT, WALK_FRAME_WIDTH } from "@/lib/world2d/constants"
import { getWorldManifest } from "@/lib/world2d/tile-manifest"
import {
  SLICE_MARKERS_ATLAS_JSON,
  SLICE_MARKERS_ATLAS_KEY,
  SLICE_MARKERS_ATLAS_PNG,
  sliceMarkerAnimations,
} from "@/lib/world2d/slice-markers"

/** Queue sprites-v1 sheets, npc marker, and world UI atlas on a Phaser loader. */
export function queueWorld2dSpriteLoads(load: Phaser.Loader.LoaderPlugin): void {
  const manifest = getWorldManifest()
  for (const [character, tex] of Object.entries(getSpritesV1Textures())) {
    load.spritesheet(`${character}-walk`, spritesV1SheetUrl(tex.walk.file), {
      frameWidth: WALK_FRAME_WIDTH,
      frameHeight: WALK_FRAME_HEIGHT,
    })
    load.spritesheet(`${character}-idle`, spritesV1SheetUrl(tex.idle.file), {
      frameWidth: WALK_FRAME_WIDTH,
      frameHeight: WALK_FRAME_HEIGHT,
    })
  }
  load.spritesheet(NPC_MARKER_TEXTURE, manifest.sprites.npc, {
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
  })
  load.atlas(WORLD_UI_ATLAS_KEY, WORLD_UI_ATLAS_PNG, WORLD_UI_ATLAS_JSON)
  load.atlas(SLICE_MARKERS_ATLAS_KEY, SLICE_MARKERS_ATLAS_PNG, SLICE_MARKERS_ATLAS_JSON)
}

/** Register animations from sprites-v1-anims.json (no hand-authored frame lists). */
export function createSpritesV1Animations(anims: AnimManagerLike): void {
  for (const def of getSpritesV1Anims()) {
    if (anims.exists(def.key)) continue
    anims.create({
      key: def.key,
      frames: def.frames.map((f) => ({ key: f.key, frame: f.frame })),
      frameRate: def.frameRate,
      repeat: def.repeat,
    })
  }
  for (const def of sliceMarkerAnimations()) {
    if (anims.exists(def.key)) continue
    anims.create({
      key: def.key,
      frames: def.frames.map((frame) => ({ key: SLICE_MARKERS_ATLAS_KEY, frame })),
      frameRate: 6,
      repeat: -1,
    })
  }
}