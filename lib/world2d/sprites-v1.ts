import spritesV1Anims from "@/public/world/sprites/v1.1/sprites-v1.1-anims.json"
import worldUiAtlas from "@/public/world/sprites/v1/world-ui/world-ui-atlas.json"
import {
  ART_SPRITE_SCALE,
  WALK_FRAME_HEIGHT,
  WALK_FRAME_WIDTH,
  PLAYER_BODY_HEIGHT,
  PLAYER_BODY_WIDTH,
} from "@/lib/world2d/constants"
import type { WalkDirection } from "@/lib/world2d/constants"

export const SPRITES_V1_BASE = "/world/sprites/v1"
export const SPRITES_V11_BASE = "/world/sprites/v1.1"
export const WORLD_UI_ATLAS_KEY = "world-ui"
export const WORLD_UI_ATLAS_JSON = `${SPRITES_V1_BASE}/world-ui/world-ui-atlas.json`
export const WORLD_UI_ATLAS_PNG = `${SPRITES_V1_BASE}/world-ui/world-ui-atlas.png`
export const NPC_MARKER_TEXTURE = "npc-marker"

/** Lyra character sheet keys bound to shipped explore npc ids. */
export const SPRITES_V1_NPC_BINDINGS: Record<string, readonly string[]> = {
  mira: ["ysra-venn", "ysra_venn"],
  doran: ["orren-vale", "orren_vale"],
  selene: ["nerissa-tide", "nerissa_tide"],
  "npc-gran-hesk": ["gran-hesk", "gran_hesk"],
  "npc-prior-aldrin": ["prior-aldrin", "prior_aldrin"],
  "npc-seraphine-dumont": ["seraphine-dumont", "seraphine_dumont"],
}

export type SpritesV1AnimsFile = {
  frameWidth: number
  frameHeight: number
  origin: { x: number; y: number }
  textures: Record<
    string,
    { walk: { file: string }; idle: { file: string } }
  >
  anims: Array<{
    key: string
    texture: string
    frames: Array<{ key: string; frame: number }>
    frameRate: number
    repeat: number
  }>
}

export type WorldUiAtlasFile = {
  elements: Record<
    string,
    {
      hitAreaSourcePx: [number, number]
    }
  >
}

const animsFile = spritesV1Anims as SpritesV1AnimsFile
const uiAtlas = worldUiAtlas as unknown as WorldUiAtlasFile

export function getSpritesV1Anims(): SpritesV1AnimsFile["anims"] {
  return animsFile.anims
}

export function getSpritesV1Textures(): SpritesV1AnimsFile["textures"] {
  return animsFile.textures
}

export function spritesV1SheetUrl(file: string): string {
  if (file.startsWith("../sprites-v1/")) {
    return `${SPRITES_V1_BASE}/${file.slice("../sprites-v1/".length)}`
  }
  return `${SPRITES_V11_BASE}/${file}`
}

export function normalizeNpcIdForSprite(npcId: string): string {
  return npcId.trim().toLowerCase().replace(/_/g, "-")
}

export function spritesV1CharacterForNpc(npcId: string): keyof typeof animsFile.textures | null {
  const key = normalizeNpcIdForSprite(npcId)
  for (const [character, ids] of Object.entries(SPRITES_V1_NPC_BINDINGS)) {
    if (ids.some((id) => normalizeNpcIdForSprite(id) === key)) {
      return character as keyof typeof animsFile.textures
    }
  }
  return null
}

export function spritesV1IdleAnimKey(character: string, facing: WalkDirection): string {
  return `${character}-idle-${facing}`
}

export function spritesV1WalkAnimKey(character: string, facing: WalkDirection): string {
  return `${character}-walk-${facing}`
}

export function npcFacingToWalkDirection(facing: "left" | "right" | undefined): WalkDirection {
  return facing === "left" ? "left" : facing === "right" ? "right" : "down"
}

export function worldUiHitAreaLogicalPx(frame: keyof typeof uiAtlas.elements): {
  width: number
  height: number
} {
  const el = uiAtlas.elements[frame]
  const [w, h] = el?.hitAreaSourcePx ?? [88, 88]
  return { width: w * ART_SPRITE_SCALE, height: h * ART_SPRITE_SCALE }
}

type ArcadeBodyLike = {
  setSize: (w: number, h: number) => void
  setOffset: (x: number, y: number) => void
}

export function applyCharacterSpriteBody(sprite: {
  setScale: (s: number) => void
  setOrigin: (x: number, y: number) => void
  body?: ArcadeBodyLike | null
}): void {
  sprite.setScale(ART_SPRITE_SCALE)
  sprite.setOrigin(animsFile.origin.x, animsFile.origin.y)
  if (!sprite.body) return
  const bw = PLAYER_BODY_WIDTH / ART_SPRITE_SCALE
  const bh = PLAYER_BODY_HEIGHT / ART_SPRITE_SCALE
  sprite.body.setSize(bw, bh)
  sprite.body.setOffset((WALK_FRAME_WIDTH - bw) / 2, WALK_FRAME_HEIGHT - bh - 4)
}

export function depthFromFeetY(feetY: number): number {
  return feetY
}