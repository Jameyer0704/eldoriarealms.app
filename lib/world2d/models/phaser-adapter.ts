/**
 * Thin Phaser adapter. Game data lives in engine-agnostic registries.
 * A later engine switch should replace only this file.
 */
import type Phaser from "phaser"
import { listCreatureModels } from "@/lib/world2d/models/creatures"
import {
  ITEM_ICON_ATLAS_JSON,
  ITEM_ICON_ATLAS_KEY,
  ITEM_ICON_ATLAS_PNG,
} from "@/lib/world2d/models/icons"
import { listPropModels } from "@/lib/world2d/models/props"

export function queueCreatureModelLoads(load: Phaser.Loader.LoaderPlugin): void {
  for (const model of listCreatureModels()) {
    load.spritesheet(model.textureKey, model.sheetUrl, {
      frameWidth: model.frameWidth,
      frameHeight: model.frameHeight,
    })
  }
}

export function queueItemIconAtlas(load: Phaser.Loader.LoaderPlugin): void {
  load.atlas(ITEM_ICON_ATLAS_KEY, ITEM_ICON_ATLAS_PNG, ITEM_ICON_ATLAS_JSON)
}

export function queuePropModelLoads(load: Phaser.Loader.LoaderPlugin): void {
  for (const model of listPropModels()) {
    load.spritesheet(model.textureKey, model.sheetUrl, {
      frameWidth: model.frameWidth,
      frameHeight: model.frameHeight,
    })
  }
}

export function createPropModelAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const model of listPropModels()) {
    for (const def of model.anims) {
      if (anims.exists(def.key)) continue
      anims.create({
        key: def.key,
        frames: def.frames.map((frame) => ({ key: model.textureKey, frame })),
        frameRate: def.frameRate,
        repeat: def.repeat,
      })
    }
  }
}

export function createCreatureModelAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const model of listCreatureModels()) {
    for (const byDir of Object.values(model.anims)) {
      for (const def of Object.values(byDir)) {
        if (anims.exists(def.key)) continue
        anims.create({
          key: def.key,
          frames: def.frames.map((frame) => ({ key: model.textureKey, frame })),
          frameRate: def.frameRate,
          repeat: def.repeat,
        })
      }
    }
  }
}
