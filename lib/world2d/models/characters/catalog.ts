import {
  WORLD2D_FEET_Y,
  WORLD2D_FRAME_HEIGHT,
  WORLD2D_FRAME_WIDTH,
  WORLD2D_SPRITE_ORIGIN,
  WORLD2D_SPRITE_SCALE,
  world2dSheetGrid,
} from "@/lib/world2d/models/characters/anims"
import type {
  CharacterAnimName,
  CharacterAnimSheet,
  CharacterModel,
} from "@/lib/world2d/models/characters/types"

const FRAME = {
  width: WORLD2D_FRAME_WIDTH,
  height: WORLD2D_FRAME_HEIGHT,
  originX: WORLD2D_SPRITE_ORIGIN.x,
  originY: WORLD2D_SPRITE_ORIGIN.y,
  scale: WORLD2D_SPRITE_SCALE,
  feetY: WORLD2D_FEET_Y,
} as const

function authoredSheets(id: string): CharacterModel["sheets"] {
  const anims: CharacterAnimName[] = ["idle", "walk", "attack", "hurt", "death"]
  return Object.fromEntries(anims.map((anim) => [anim, world2dSheetGrid(id, anim)])) as CharacterModel["sheets"]
}

function lyraSheet(
  src: string,
  cols: number,
  rows: number,
  framesPerDirection: number,
  frameRate: number,
  repeat: number,
): CharacterAnimSheet {
  return {
    src,
    cols,
    rows,
    frameW: WORLD2D_FRAME_WIDTH,
    frameH: WORLD2D_FRAME_HEIGHT,
    framesPerDirection,
    frameRate,
    repeat,
  }
}

/** Existing Lyra 4-dir sheets: walk 4x4, idle 4x1. Combat hooks reuse idle until 8/4 sheets land. */
function lyraSheets(walkSrc: string, idleSrc: string): CharacterModel["sheets"] {
  const walk = lyraSheet(walkSrc, 4, 4, 4, 8, -1)
  const idle = lyraSheet(idleSrc, 4, 1, 1, 1, 0)
  return { idle, walk, attack: idle, hurt: idle, death: idle }
}

function model(
  partial: Omit<CharacterModel, "adult" | "frame" | "sheets"> & {
    id: string
    sheets: CharacterModel["sheets"]
  },
): CharacterModel {
  return {
    ...partial,
    adult: true,
    frame: FRAME,
  }
}

/**
 * Slice cast. Player / Gran / Prior keep the shipped Lyra romantasy sheets.
 * Kael is the Rivervale romanceable companion and uses the authored 64x96 sheet set.
 */
export const CHARACTER_MODELS: readonly CharacterModel[] = [
  model({
    id: "player",
    aliases: ["player-river", "avatar-player"],
    name: "River traveler",
    age: 24,
    romanceable: false,
    role: "player",
    body: { base: "androgynous", skinTone: "#C98A62" },
    hair: { style: "tied-back", color: "#3A2418" },
    outfitLayers: [{ slot: "outfit", id: "travel-coat-teal" }],
    accessories: [{ slot: "accessory", id: "satchel" }],
    slice: true,
    sheets: lyraSheets(
      "/world/sprites/v1.1/player-walk-v2.png",
      "/world/sprites/v1/player-idle.png",
    ),
  }),
  model({
    id: "kael-thornmantle",
    aliases: ["kael_rivervale", "kael-rivervale"],
    name: "Kael Thornmantle",
    age: 27,
    romanceable: true,
    role: "npc",
    body: { base: "masculine", skinTone: "#C48A62" },
    hair: { style: "tied-back", color: "#6B3E24" },
    outfitLayers: [{ slot: "outfit", id: "leather-jacket" }],
    accessories: [{ slot: "accessory", id: "river-stone-ring" }],
    slice: true,
    sheets: authoredSheets("kael-thornmantle"),
  }),
  model({
    id: "gran-hesk",
    aliases: ["gran_innkeep", "gran-innkeep", "npc-gran-hesk"],
    name: "Gran Hesk",
    age: 58,
    romanceable: false,
    role: "npc",
    body: { base: "feminine", skinTone: "#D7A07A" },
    hair: { style: "grey-bun", color: "#8A847C" },
    outfitLayers: [{ slot: "outfit", id: "inn-apron" }],
    accessories: [{ slot: "accessory", id: "inn-keys" }],
    slice: true,
    sheets: lyraSheets(
      "/world/sprites/v1.1/npc-gran-hesk-walk.png",
      "/world/sprites/v1.1/npc-gran-hesk-idle.png",
    ),
  }),
  model({
    id: "prior-aldrin",
    aliases: ["prior_aldrin", "npc-prior-aldrin"],
    name: "Prior Aldrin",
    age: 40,
    romanceable: false,
    role: "npc",
    body: { base: "masculine", skinTone: "#E0B089" },
    hair: { style: "tonsure", color: "#8A8178" },
    outfitLayers: [{ slot: "outfit", id: "healer-robes" }],
    accessories: [{ slot: "accessory", id: "sun-pendant" }],
    slice: true,
    sheets: lyraSheets(
      "/world/sprites/v1.1/npc-prior-aldrin-walk.png",
      "/world/sprites/v1.1/npc-prior-aldrin-idle.png",
    ),
  }),
]
