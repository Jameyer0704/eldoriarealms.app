import type { WalkDirection } from "@/lib/world2d/constants"
import {
  EXPLORE_SPRITE_FRAME,
  EXPLORE_SPRITE_SHEETS,
  getExploreSpriteSheet,
  type ExploreSheetLayout,
  type ExploreSpriteSheet,
} from "@/lib/world2d/models/characters/explore-sheets"

/** Harbor estuary map NPC ids, including Nerissa when her hotspot is visible. */
export const HARBOR_WORLD2D_NPC_IDS = [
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
] as const

export const NEUTRAL_HUMANOID_SHEET = "npc-neutral-humanoid" as const

export const EXPLORE_NPC_SHEET_BY_ID: Record<string, ExploreSpriteSheet> = {
  "ysra-venn": "npc-ysra-venn",
  "orren-vale": "npc-orren-vale",
  miri: "npc-miri",
  "miri-lark": "npc-miri",
  "cael-maren": "npc-cael-maren",
  "nerissa-solis": "npc-nerissa-solis",
  "nerissa-tide": "npc-nerissa-solis",
  "corwin-tamsell": "npc-corwin-tamsell",
  "pell-ashby": "npc-pell-ashby",
  mara: "npc-mara",
  "nyx-arden": "npc-nyx-arden",
  "dame-ilsa-brennick": "npc-dame-ilsa-brennick",
}

export const EXPLORE_WORLD_NPC_HEIGHT_PX = 48

export type ExploreWorldSheetId = ExploreSpriteSheet | typeof NEUTRAL_HUMANOID_SHEET

export function exploreWorldSheetForNpc(npcId: string): ExploreWorldSheetId {
  const key = npcId.trim().toLowerCase().replace(/_/g, "-")
  return EXPLORE_NPC_SHEET_BY_ID[key] ?? NEUTRAL_HUMANOID_SHEET
}

export function exploreWorldTextureKey(sheet: ExploreWorldSheetId, kind: "idle" | "walk"): string {
  return `explore-${sheet}-${kind}`
}

export function exploreWorldAnimKey(
  sheet: ExploreWorldSheetId,
  anim: "idle" | "walk",
  facing: WalkDirection,
): string {
  const dir = facing === "left" ? "right" : facing
  return `explore-${sheet}-${anim}-${dir}`
}

function layoutFor(sheet: ExploreWorldSheetId): ExploreSheetLayout | null {
  if (sheet === NEUTRAL_HUMANOID_SHEET) return null
  return getExploreSpriteSheet(sheet)
}

function frameIndex(cols: number, col: number, row: number): number {
  return row * cols + col
}

type LoaderLike = {
  spritesheet: (
    key: string,
    url: string,
    config: { frameWidth: number; frameHeight: number },
  ) => unknown
}

type AnimLike = {
  exists: (key: string) => boolean
  create: (config: {
    key: string
    frames: Array<{ key: string; frame: number }>
    frameRate: number
    repeat: number
  }) => unknown
}

type SpriteLike = {
  setScale: (value: number) => unknown
  setOrigin: (x: number, y: number) => unknown
  setDepth?: (value: number) => unknown
  setFlipX?: (flip: boolean) => unknown
  anims?: { play: (key: string, ignoreIfPlaying?: boolean) => unknown }
}

type CanvasTextureLike = {
  getContext: () => CanvasRenderingContext2D | null
  refresh: () => void
  add?: (name: number, sourceIndex: number, x: number, y: number, width: number, height: number) => unknown
}

type SceneLike = {
  add: { sprite: (x: number, y: number, texture: string, frame?: number) => SpriteLike }
  anims: AnimLike
  textures?: {
    exists: (key: string) => boolean
    createCanvas?: (key: string, width: number, height: number) => CanvasTextureLike | null
  }
}

export function queueExploreWorldSpriteLoads(load: LoaderLike): void {
  const seen = new Set<string>()
  for (const sheet of Object.keys(EXPLORE_SPRITE_SHEETS) as ExploreSpriteSheet[]) {
    if (sheet === "avatar-player") continue
    const layout = EXPLORE_SPRITE_SHEETS[sheet]
    for (const kind of ["idle", "walk"] as const) {
      const grid = layout[kind]
      const key = exploreWorldTextureKey(sheet, kind)
      if (seen.has(key)) continue
      seen.add(key)
      load.spritesheet(key, grid.src, {
        frameWidth: grid.frameW,
        frameHeight: grid.frameH,
      })
    }
  }
}

function ensureNeutralHumanoidTextures(scene: SceneLike): void {
  const idleKey = exploreWorldTextureKey(NEUTRAL_HUMANOID_SHEET, "idle")
  const walkKey = exploreWorldTextureKey(NEUTRAL_HUMANOID_SHEET, "walk")
  if (scene.textures?.exists(idleKey) && scene.textures.exists(walkKey)) return
  const cols = 5
  const rows = 3
  const width = cols * EXPLORE_SPRITE_FRAME.frameW
  const height = rows * EXPLORE_SPRITE_FRAME.frameH
  for (const key of [idleKey, walkKey]) {
    if (scene.textures?.exists(key)) continue
    const canvas = scene.textures?.createCanvas?.(key, width, height)
    const ctx = canvas?.getContext()
    if (!canvas || !ctx) continue
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        paintNeutralHumanoid(
          ctx,
          col * EXPLORE_SPRITE_FRAME.frameW,
          row * EXPLORE_SPRITE_FRAME.frameH,
          row,
          col,
        )
      }
    }
    canvas.refresh()
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        canvas.add?.(
          frameIndex(cols, col, row),
          0,
          col * EXPLORE_SPRITE_FRAME.frameW,
          row * EXPLORE_SPRITE_FRAME.frameH,
          EXPLORE_SPRITE_FRAME.frameW,
          EXPLORE_SPRITE_FRAME.frameH,
        )
      }
    }
  }
}

function paintNeutralHumanoid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  row: number,
  col: number,
): void {
  const step = col === 0 ? 0 : (col % 2 === 0 ? 6 : -6)
  ctx.save()
  ctx.translate(ox, oy)
  ctx.fillStyle = "#6d6258"
  ctx.beginPath()
  ctx.ellipse(80, 46, 22, 24, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#8a7d70"
  ctx.fillRect(58, 70, 44, 62)
  ctx.fillStyle = "#5c534c"
  ctx.fillRect(62 + step, 130, 14, 48)
  ctx.fillRect(84 - step, 130, 14, 48)
  if (row === 2) {
    ctx.fillStyle = "#6d6258"
    ctx.fillRect(96, 78, 28, 12)
  }
  ctx.restore()
}

export function createExploreWorldSpriteAnimations(scene: SceneLike): void {
  ensureNeutralHumanoidTextures(scene)
  const sheets: ExploreWorldSheetId[] = [
    ...(Object.keys(EXPLORE_SPRITE_SHEETS) as ExploreSpriteSheet[]).filter((id) => id !== "avatar-player"),
    NEUTRAL_HUMANOID_SHEET,
  ]
  for (const sheet of sheets) {
    const layout = layoutFor(sheet)
    for (const facing of ["down", "right", "up"] as const) {
      const idleKey = exploreWorldAnimKey(sheet, "idle", facing)
      const walkKey = exploreWorldAnimKey(sheet, "walk", facing)
      if (!scene.anims.exists(idleKey)) {
        const idleGrid = layout?.idle
        const idleCell = layout?.idleCell[facing] ?? { col: 0, row: facing === "up" ? 0 : facing === "right" ? 1 : 0 }
        const idleCols = idleGrid?.cols ?? 5
        scene.anims.create({
          key: idleKey,
          frames: [{ key: exploreWorldTextureKey(sheet, "idle"), frame: frameIndex(idleCols, idleCell.col, idleCell.row) }],
          frameRate: 1,
          repeat: -1,
        })
      }
      if (!scene.anims.exists(walkKey)) {
        const walkGrid = layout?.walk
        const walkCell = layout?.walkCell[facing] ?? { col: 1, row: facing === "up" ? 0 : facing === "right" ? 2 : 0 }
        const cols = walkGrid?.cols ?? 5
        const frames = []
        for (let col = 1; col < cols; col++) {
          frames.push({
            key: exploreWorldTextureKey(sheet, "walk"),
            frame: frameIndex(cols, col, walkCell.row),
          })
        }
        scene.anims.create({
          key: walkKey,
          frames: frames.length > 0 ? frames : [{ key: exploreWorldTextureKey(sheet, "walk"), frame: 0 }],
          frameRate: 8,
          repeat: -1,
        })
      }
    }
  }
}

export function spawnExploreWorldNpc(
  scene: SceneLike,
  npcId: string,
  x: number,
  y: number,
  facing: WalkDirection = "down",
): SpriteLike | null {
  createExploreWorldSpriteAnimations(scene)
  const sheet = exploreWorldSheetForNpc(npcId)
  const texture = exploreWorldTextureKey(sheet, "idle")
  if (scene.textures && !scene.textures.exists(texture)) return null
  const sprite = scene.add.sprite(x, y, texture, 0)
  sprite.setScale(EXPLORE_WORLD_NPC_HEIGHT_PX / EXPLORE_SPRITE_FRAME.frameH)
  sprite.setOrigin(0.5, 1)
  sprite.setDepth?.(y)
  playExploreWorldNpcAnim(sprite, npcId, "idle", facing)
  return sprite
}

export function playExploreWorldNpcAnim(
  sprite: SpriteLike,
  npcId: string,
  anim: "idle" | "walk",
  facing: WalkDirection,
): void {
  const sheet = exploreWorldSheetForNpc(npcId)
  sprite.setFlipX?.(facing === "left")
  sprite.anims?.play(exploreWorldAnimKey(sheet, anim, facing), true)
}
