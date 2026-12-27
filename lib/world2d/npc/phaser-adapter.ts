import type Phaser from "phaser"
import {
  NPC_SHEET_FILES,
  npcAnimationDefs,
  npcIdleTextureKey,
  npcSheetUrl,
  npcWalkTextureKey,
  type NpcSheetKey,
} from "@/lib/world2d/npc/sprites"

/** Phaser-only NPC texture preload. Game rules live in engine-agnostic modules. */
export function queueNpcSpriteLoads(load: Phaser.Loader.LoaderPlugin): void {
  for (const [sheet, files] of Object.entries(NPC_SHEET_FILES) as Array<
    [NpcSheetKey, { walk: string; idle: string }]
  >) {
    load.spritesheet(npcWalkTextureKey(sheet), npcSheetUrl(files.walk), {
      frameWidth: 64,
      frameHeight: 96,
    })
    load.spritesheet(npcIdleTextureKey(sheet), npcSheetUrl(files.idle), {
      frameWidth: 64,
      frameHeight: 96,
    })
  }
}

/** Phaser-only NPC animation registration. */
export function createNpcAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const sheet of Object.keys(NPC_SHEET_FILES) as NpcSheetKey[]) {
    for (const def of npcAnimationDefs(sheet)) {
      if (anims.exists(def.key)) continue
      anims.create(def)
    }
  }
}
