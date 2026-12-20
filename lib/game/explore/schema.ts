import { z } from "zod"

export const EXPLORE_WALK_ROWS = 18
export const EXPLORE_WALK_COLS = 32

export const actionSourceSchema = z.enum(["tap", "radial", "dialogue", "typed", "map", "combat"])
export const actionVerbSchema = z.enum([
  "move",
  "talk",
  "flirt",
  "inspect",
  "pick_up",
  "open",
  "attack",
  "buy",
  "sell",
  "steal",
  "use_item",
  "give_gift",
  "cast",
  "go_through",
  "pick_lock",
  "travel",
  "wait",
  "dialogue_choice",
  "freeform",
])

export const radialActionSchema = z.enum([
  "talk",
  "flirt",
  "give_gift",
  "inspect",
  "pick_up",
  "open",
  "attack",
  "buy",
  "steal",
  "use_item",
  "cast",
  "go_through",
  "pick_lock",
])

export const hotspotTypeSchema = z.enum(["npc", "door", "object", "loot", "container", "shop", "enemy"])

export const pointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
})

export const timeOfDaySchema = z.enum(["dawn", "morning", "afternoon", "dusk", "night"])

export interface ExploreCondition {
  flag?: string
  flagValue?: boolean | string | number
  time?: Array<z.infer<typeof timeOfDaySchema>>
  questStep?: { questId: string; stepId: string }
  hasItem?: string
  bondMin?: { npcId: string; stage: string }
  not?: ExploreCondition
  any?: ExploreCondition[]
  all?: ExploreCondition[]
}

export const exploreConditionSchema: z.ZodType<ExploreCondition> = z.lazy(() =>
  z.object({
    flag: z.string().optional(),
    flagValue: z.union([z.boolean(), z.string(), z.number()]).optional(),
    time: z.array(timeOfDaySchema).optional(),
    questStep: z.object({ questId: z.string(), stepId: z.string() }).optional(),
    hasItem: z.string().optional(),
    bondMin: z.object({ npcId: z.string(), stage: z.string() }).optional(),
    not: exploreConditionSchema.optional(),
    any: z.array(exploreConditionSchema).optional(),
    all: z.array(exploreConditionSchema).optional(),
  }),
)

export const hotspotShapeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("rect"), x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().min(0).max(1), h: z.number().min(0).max(1) }),
  z.object({ kind: z.literal("circle"), x: z.number().min(0).max(1), y: z.number().min(0).max(1), r: z.number().min(0).max(1) }),
])

export const exploreHotspotSchema = z.object({
  id: z.string().min(1),
  type: hotspotTypeSchema,
  label: z.string().min(1).max(32),
  shape: hotspotShapeSchema,
  mobile: pointSchema.optional(),
  standAt: pointSchema,
  refId: z.string().optional(),
  defaultAction: radialActionSchema,
  actions: z.array(radialActionSchema).min(1).max(8),
  visibleWhen: exploreConditionSchema.optional(),
  lockedWhen: exploreConditionSchema.and(z.object({ reason: z.string().min(1) })).optional(),
  loot: z.array(z.object({ itemId: z.string(), qty: z.number().int().positive() })).optional(),
  inspectText: z.string().max(160).optional(),
  once: z.boolean().optional(),
  spriteKey: z.string().optional(),
  rating: z.enum(["pg13", "mature"]).optional(),
})

export const npcSpawnSchema = z.object({
  npcId: z.string(),
  at: pointSchema,
  facing: z.enum(["left", "right"]).optional(),
  schedule: z.record(timeOfDaySchema, pointSchema.nullable()).optional(),
  visibleWhen: exploreConditionSchema.optional(),
  hotspotId: z.string(),
})

const sceneExitTurnsSchema = z.preprocess(
  (value) => (value === 0 ? 1 : value),
  z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
)

const exitUnlockSchema = z.union([
  z.object({
    item_id: z.string().min(1),
    flag: z.string().min(1).optional(),
    also_quest_step: z.object({ questId: z.string(), stepId: z.string() }).optional(),
    label: z.string().optional(),
  }),
  z.object({ quest_id: z.string(), step_id: z.string() }),
  z.object({
    npc_id: z.string(),
    min_stage: z.string(),
    or_romance_declined: z.boolean().optional(),
    label: z.string().optional(),
  }),
])

export const sceneExitSchema = z.object({
  hotspotId: z.string(),
  to: z.string(),
  exitKey: z.string(),
  label: z.string().max(22),
  /** In-game travel-clock turns; defaults to 1 (Wren amendments §Amendments). */
  turns: sceneExitTurnsSchema,
  arriveAt: pointSchema,
  hidden: z.boolean().optional(),
  revealFlag: z.string().optional(),
  lockedUntil: z.string().optional(),
  unlock: exitUnlockSchema.optional(),
})

// Region records are map nodes and have no walk grid of their own. Enter
// through their world-catalog hub. A door leaving that hub leads to its road.
const regionEntrances = new Map([
  ["loc-rivervale", "loc-lantern-bridge"],
  ["loc-llerivalen", "loc-sunken-court"],
  ["loc-silvergale", "loc-starfall-academy"],
  ["loc-frosthold", "loc-blackmere-castle"],
  ["loc-emberforge", "loc-ironspire"],
  ["loc-silkwood", "loc-shifting-canopy"],
  ["loc-ashbound", "loc-cinderwatch"],
])

export const exploreSceneSchema = z.object({
  schema: z.literal(1),
  locationId: z.string(),
  region: z.string(),
  template: z.enum(["tavern", "shop", "cave", "wild", "room", "street"]).optional(),
  layers: z
    .object({
      background: z.record(z.enum(["day", "dusk", "night"]), z.string()).optional(),
      midground: z.record(z.enum(["day", "dusk", "night"]), z.string()),
      foreground: z.string().optional(),
      foregroundByTime: z.record(z.enum(["day", "dusk", "night"]), z.string()).optional(),
      ambient: z.array(z.string()).max(3).optional(),
      mobileMidground: z.record(z.enum(["day", "dusk", "night"]), z.string()).optional(),
    })
    .passthrough(),
  focal: pointSchema.optional(),
  lighting: z
    .record(
      timeOfDaySchema,
      z.object({
        tint: z.string(),
        lights: z
          .array(z.object({ x: z.number(), y: z.number(), r: z.number(), color: z.string() }))
          .optional(),
      }),
    )
    .optional(),
  walkable: z.array(z.string().length(EXPLORE_WALK_COLS)).length(EXPLORE_WALK_ROWS),
  spawns: z
    .object({ default: pointSchema })
    .catchall(pointSchema),
  hotspots: z.array(exploreHotspotSchema),
  npcSpawns: z.array(npcSpawnSchema),
  exits: z.array(sceneExitSchema),
  combat: z
    .object({
      enabled: z.boolean(),
      enemySpawns: z.array(z.object({ enemyId: z.string(), at: pointSchema })).optional(),
      bossId: z.string().optional(),
    })
    .optional(),
  shops: z.array(z.string()).optional(),
  audio: z
    .object({
      day: z.string().optional(),
      night: z.string().optional(),
      combat: z.string().optional(),
    })
    .optional(),
  rating: z.enum(["pg13", "mature"]),
}).transform((scene) => {
  // Keep exitKey and hotspotId stable for saved unlocks and return travel.
  for (const exit of scene.exits) {
    const hub = regionEntrances.get(exit.to)
    if (hub) exit.to = hub === scene.locationId ? `${scene.region}-road` : hub
  }
  return scene
})

export type ExploreScene = z.infer<typeof exploreSceneSchema>
export type ExploreHotspot = z.infer<typeof exploreHotspotSchema>

const timeOfDayOpenSchema = z.enum(["dawn", "morning", "afternoon", "dusk", "night"])

export const exploreShopStockEntrySchema = z.object({
  itemId: z.string().min(1),
  qty: z.union([z.number().int().positive(), z.literal("unlimited")]),
  restockDays: z.number().int().positive().optional(),
})

export const exploreShopDefSchema = z.object({
  id: z.string().min(1),
  locationId: z.string().min(1),
  merchantNpcId: z.string().nullable(),
  stock: z.array(exploreShopStockEntrySchema).min(1),
  buyMultiplier: z.number().positive(),
  sellMultiplier: z.number().positive(),
  openTimes: z.array(timeOfDayOpenSchema).min(1),
})

export const exploreShopMerchantSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    role: z.string().optional(),
    age: z.number().int().optional(),
    adult: z.boolean().optional(),
    romanceable: z.boolean().optional(),
    shop_ids: z.array(z.string()).min(1),
  })
  .passthrough()

export const exploreShopsFileSchema = z
  .object({
    schema: z.literal(1),
    shops: z.array(exploreShopDefSchema),
    merchants: z.array(exploreShopMerchantSchema).optional(),
  })
  .passthrough()

export type ExploreShopDef = z.infer<typeof exploreShopDefSchema>
export type ExploreShopMerchant = z.infer<typeof exploreShopMerchantSchema>

export const exploreTemplateDefSchema = z.object({
  sceneKey: z.string().min(1),
  walkable: z.array(z.string().length(EXPLORE_WALK_COLS)).length(EXPLORE_WALK_ROWS),
  spawns: z.object({ default: pointSchema }).catchall(pointSchema),
  defaultHotspots: z.array(z.string()).optional(),
})

export const exploreTemplatesFileSchema = z
  .object({
    schema: z.literal(1),
    templates: z.record(exploreTemplateDefSchema),
  })
  .passthrough()

export type ExploreTemplatesFile = z.infer<typeof exploreTemplatesFileSchema>

export type PlayerAction = {
  id: string
  sessionId: string
  source: z.infer<typeof actionSourceSchema>
  verb: z.infer<typeof actionVerbSchema>
  target?: {
    kind: "npc" | "door" | "object" | "loot" | "container" | "shop" | "enemy" | "location" | "cell"
    id: string
  }
  itemId?: string
  spellId?: string
  choiceId?: string
  to?: { x: number; y: number }
  text?: string
  clientTurn: number
}

export function normToWalkCell(x: number, y: number): { row: number; col: number } {
  const col = Math.min(EXPLORE_WALK_COLS - 1, Math.max(0, Math.floor(x * EXPLORE_WALK_COLS)))
  const row = Math.min(EXPLORE_WALK_ROWS - 1, Math.max(0, Math.floor(y * EXPLORE_WALK_ROWS)))
  return { row, col }
}

export function isWalkableCell(walkable: string[], row: number, col: number): boolean {
  if (row < 0 || row >= EXPLORE_WALK_ROWS || col < 0 || col >= EXPLORE_WALK_COLS) return false
  return walkable[row]?.[col] === "."
}

const ART_TIMES = ["day", "dusk", "night"] as const

function artLocationPattern(locationId: string): string {
  // The shipped tavern uses "lantern-and-lark", the location ID omits "and".
  if (locationId === "loc-lantern-lark") return "lantern-(?:and-)?lark"
  return locationId.replace(/^loc-/, "")
}

function isPlaceholderArtKey(key: string): boolean {
  return key.startsWith("TODO:")
}

/** Wren amendments: scene/sky and mid/fg keys resolve to Lyra layer manifest ids. */
export function validateExploreLayerArtKeys(
  locationId: string,
  layers: ExploreScene["layers"],
): string[] {
  const errors: string[] = []
  const slug = artLocationPattern(locationId)

  if (layers.background) {
    for (const time of ART_TIMES) {
      const key = layers.background[time]
      if (!key || isPlaceholderArtKey(key)) continue
      const skyMid = `^location-${slug}-${time}-(?:sky|mid)$`
      const sceneSky = `^scene-${slug}-sky-${time}$`
      if (!new RegExp(skyMid).test(key) && !new RegExp(sceneSky).test(key)) {
        errors.push(`art_key_background:${time}:${key}`)
      }
    }
  }

  for (const time of ART_TIMES) {
    const key = layers.midground[time]
    if (!key) continue
    if (isPlaceholderArtKey(key)) continue
    const midResolved = `^location-${slug}-${time}-mid$`
    const midShorthand = `^location-${slug}-${time}$`
    const sceneMid = `^scene-${slug}-${time}$`
    if (
      !new RegExp(midResolved).test(key) &&
      !new RegExp(midShorthand).test(key) &&
      !new RegExp(sceneMid).test(key)
    ) {
      errors.push(`art_key_midground:${time}:${key}`)
    }
  }

  const validateFgKey = (key: string, label: string) => {
    if (isPlaceholderArtKey(key)) return
    const fgTime = new RegExp(`^location-${slug}-(?:day|dusk|night)-fg$`)
    const fgScene = new RegExp(`^scene-${slug}-fg$`)
    if (!fgTime.test(key) && !fgScene.test(key)) {
      errors.push(`art_key_${label}:${key}`)
    }
  }

  if (layers.foreground) {
    validateFgKey(layers.foreground, "foreground")
  }

  const fgByTime = (layers as { foregroundByTime?: Record<string, string> }).foregroundByTime
  if (fgByTime) {
    for (const [time, key] of Object.entries(fgByTime)) {
      validateFgKey(key, `foregroundByTime_${time}`)
    }
  }

  return errors
}

function hotspotAnchor(h: z.infer<typeof exploreHotspotSchema>): { x: number; y: number } {
  const { shape } = h
  if (shape.kind === "circle") return shape
  const actor = h.type === "npc" || h.type === "enemy"
  return { x: shape.x + shape.w / 2, y: shape.y + (actor ? shape.h : shape.h / 2) }
}

export function validateExploreScene(scene: ExploreScene): string[] {
  const errors: string[] = []
  const hotspotIds = new Set(scene.hotspots.map((h) => h.id))

  for (const exit of scene.exits) {
    if (!hotspotIds.has(exit.hotspotId)) {
      errors.push(`exit_missing_hotspot:${exit.exitKey}`)
    }
  }

  const checkPoint = (pt: { x: number; y: number }, label: string) => {
    const { row, col } = normToWalkCell(pt.x, pt.y)
    if (!isWalkableCell(scene.walkable, row, col)) {
      errors.push(`blocked_${label}:${row},${col}`)
    }
  }

  errors.push(...validateExploreLayerArtKeys(scene.locationId, scene.layers))

  checkPoint(scene.spawns.default, "spawn_default")
  for (const [key, pt] of Object.entries(scene.spawns)) {
    if (key === "default") continue
    checkPoint(pt, `spawn_${key}`)
  }
  for (const h of scene.hotspots) {
    // Door art can sit on a wall or at a plate edge. Its approach must still be reachable.
    if (h.type !== "door") checkPoint(hotspotAnchor(h), `hotspot_${h.id}`)
    checkPoint(h.standAt, `standAt_${h.id}`)
  }
  for (const spawn of scene.npcSpawns) {
    checkPoint(spawn.at, `npcSpawn_${spawn.npcId}`)
    if (spawn.schedule) {
      for (const [time, pt] of Object.entries(spawn.schedule)) {
        if (pt) checkPoint(pt, `npcSchedule_${spawn.npcId}_${time}`)
      }
    }
  }
  if (scene.combat?.enemySpawns) {
    for (const enemy of scene.combat.enemySpawns) {
      checkPoint(enemy.at, `enemySpawn_${enemy.enemyId}`)
    }
  }
  for (const e of scene.exits) checkPoint(e.arriveAt, `arriveAt_${e.exitKey}`)

  if (!reachableFromDefault(scene)) {
    errors.push("hotspot_unreachable")
  }

  for (const row of scene.walkable) {
    if (!/^[.#]{32}$/.test(row)) errors.push("walkable_row_invalid")
  }

  return errors
}

function reachableFromDefault(scene: ExploreScene): boolean {
  const start = normToWalkCell(scene.spawns.default.x, scene.spawns.default.y)
  const seen = new Set<string>()
  const q: Array<{ row: number; col: number }> = [start]
  const key = (r: number, c: number) => `${r},${c}`
  seen.add(key(start.row, start.col))

  // Every legal diagonal has an open cardinal route. Counting diagonals here
  // would also admit paths through two touching wall corners that A* forbids.
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]

  while (q.length) {
    const cur = q.shift()!
    for (const [dr, dc] of dirs) {
      const nr = cur.row + dr
      const nc = cur.col + dc
      const k = key(nr, nc)
      if (seen.has(k) || !isWalkableCell(scene.walkable, nr, nc)) continue
      seen.add(k)
      q.push({ row: nr, col: nc })
    }
  }

  for (const h of scene.hotspots) {
    const cell = normToWalkCell(h.standAt.x, h.standAt.y)
    if (!seen.has(key(cell.row, cell.col))) return false
  }
  return true
}
