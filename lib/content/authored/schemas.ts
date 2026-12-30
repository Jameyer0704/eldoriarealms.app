import { z } from "zod"

/** Lowercase kebab-case id (immutable once shipped). */
export const kebabIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, "id must be lowercase kebab-case")

export const contentRatingSchema = z.enum(["pg13", "mature"])

/** US state codes blocked for explicit-text mature beats (Sage legal gate). */
export const matureGeoBlockSchema = z.array(
  z.enum(["SD", "OH", "IA"]),
)

export const explicitCadenceSchema = z
  .object({
    role: z.string(),
    max_share_of_turns: z.number(),
    chainable: z.boolean(),
    rule: z.string(),
  })
  .passthrough()

/** Shared legal-gate metadata on mature dialogue (and quest step variants). */
export const matureLegalGateSchema = z
  .object({
    text_only: z.literal(true).optional(),
    characters_min_age: z.literal(21).optional(),
    image_guidance: z.string().optional(),
    explicit_cadence: explicitCadenceSchema.optional(),
    geo_block: matureGeoBlockSchema.optional(),
    fallback_when_geo_blocked: z.string().optional(),
    /** Quest `mature_variant` uses this key instead of `geo_block`. */
    explicit_geo_block: matureGeoBlockSchema.optional(),
    explicit_fallback_when_geo_blocked: z.string().optional(),
  })
  .passthrough()

const pg13BaseSchema = z
  .object({
    rating: contentRatingSchema,
    text: z.string().optional(),
  })
  .passthrough()

const questMatureVariantSchema = matureLegalGateSchema
  .extend({
    rating: contentRatingSchema,
    min_stage: z.string().optional(),
    requires: z.string().optional(),
    skip_if_romance_declined: z.boolean().optional(),
    heat: z.record(z.string()).optional(),
    consent: z
      .object({
        check_in: z.string().optional(),
        choices: z.array(z.string()).optional(),
        decline_penalty: z.string().optional(),
      })
      .passthrough()
      .optional(),
    afterglow: z.string().optional(),
    explicit_requires: z.string().optional(),
    pg13_base: z.union([z.literal("scene"), pg13BaseSchema]).optional(),
  })
  .passthrough()

const questStepSchema = z
  .object({
    id: kebabIdSchema,
    objective: z.string(),
    journal_text: z.string(),
    location_id: kebabIdSchema.optional(),
    hint: z.string().optional(),
    mature_variant: questMatureVariantSchema.nullable().optional(),
  })
  .passthrough()

/** Sage quest trigger / completion conditions (supports composite `type: "any"`). */
export type QuestCondition = {
  type: string
  conditions?: QuestCondition[]
}

export const questConditionSchema: z.ZodType<QuestCondition> = z.lazy(() =>
  z
    .object({
      type: z.string(),
      conditions: z.array(questConditionSchema).optional(),
    })
    .passthrough(),
)

const questFallbackIntroSchema = z
  .object({
    when_not_flag: z.string().optional(),
    location_id: kebabIdSchema.optional(),
    room_id: z.string().optional(),
    npc_id: kebabIdSchema.optional(),
    complete_when: questConditionSchema.optional(),
    sets_flags: z.array(z.string()).optional(),
    bond_floor: z
      .object({
        npc_id: kebabIdSchema,
        stage: z.string(),
      })
      .passthrough()
      .optional(),
    rating: contentRatingSchema.optional(),
    scene: z.string().optional(),
  })
  .passthrough()

const questRewardsSchema = z
  .object({
    item_ids: z.array(kebabIdSchema).optional(),
    unlocks: z.array(z.string()).optional(),
    xp: z.number().optional(),
    bond: z
      .array(
        z
          .object({
            npc_id: kebabIdSchema,
            /** Numeric bond change (legacy FORMAT.md). */
            delta: z.number().optional(),
            /** Event kind (Wren quest spec / Sage batches). */
            kind: z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough()

export const questRecordSchema = z
  .object({
    id: kebabIdSchema,
    title: z.string(),
    kind: z.enum(["main", "romance", "side", "faction", "daily"]),
    region: z.string(),
    giver_npc_id: kebabIdSchema.optional(),
    summary: z.string(),
    prereq_quest_ids: z.array(kebabIdSchema).optional(),
    soft_prereq_quest_ids: z.array(kebabIdSchema).optional(),
    start_when: z.union([questConditionSchema, z.string()]).optional(),
    fallback_intro: questFallbackIntroSchema.optional(),
    steps: z.array(questStepSchema).min(1),
    rewards: questRewardsSchema.optional(),
    cliffhanger: z.string().optional(),
    rating: contentRatingSchema,
  })
  .passthrough()

export const questBatchSchema = z.array(questRecordSchema)

const itemEffectSchema = z
  .object({
    stat: z.string(),
    amount: z.number(),
  })
  .passthrough()

export const itemRecordSchema = z
  .object({
    id: kebabIdSchema,
    name: z.string(),
    kind: z.enum([
      "gear",
      "gift",
      "consumable",
      "legendary",
      "boss",
      "key",
      "collectible",
    ]),
    rarity: z.enum(["common", "uncommon", "rare", "epic", "legendary"]),
    description: z.string(),
    effects: z.array(itemEffectSchema).optional(),
    spell_id: kebabIdSchema.optional(),
    gift_npc_ids: z.array(kebabIdSchema).optional(),
    drop_from: kebabIdSchema.optional(),
    rating: contentRatingSchema,
  })
  .passthrough()

export const itemBatchSchema = z.array(itemRecordSchema)

export const locationRecordSchema = z
  .object({
    id: kebabIdSchema,
    name: z.string(),
    kind: z.enum(["region", "city", "district", "room", "wild", "dungeon"]),
    parent_id: kebabIdSchema.optional(),
    region: z.string(),
    description: z.string(),
    npc_ids: z.array(kebabIdSchema).optional(),
    connection_ids: z.array(kebabIdSchema).optional(),
    child_ids: z.array(kebabIdSchema).optional(),
    rooms: z.array(z.string()).optional(),
    faction_id: kebabIdSchema.optional(),
    art_key: z.string().optional(),
    open_hours: z.string().optional(),
    rating: contentRatingSchema,
  })
  .passthrough()

export const locationBatchSchema = z.array(locationRecordSchema)

const dialogueChoiceSchema = z
  .object({
    text: z.string(),
    next_id: kebabIdSchema.optional(),
    bond_delta: z.number().optional(),
  })
  .passthrough()

const dialogueLineSchema = z
  .object({
    speaker: z.enum(["npc", "player"]),
    /** Beat copy may live on `fantasy_beats` instead (Sage romance trees). */
    text: z.string().optional(),
    choices: z.array(dialogueChoiceSchema).optional(),
  })
  .passthrough()

const dialogueConditionsSchema = z
  .object({
    bond_min: z.number().optional(),
    quest_step: z.string().optional(),
    /** Hide greeting/idle dialogue once this quest is complete. */
    hide_when_quest_complete: z.string().nullish(),
    time: z.string().optional(),
    min_stage: z.string().optional(),
    mature_mode: z.boolean().optional(),
    heat_level: z.enum(["slow_burn", "slow-burn", "steamy", "explicit"]).optional(),
    player_initiated_or_accepted: z.boolean().optional(),
    explicit_text_gate: z.string().optional(),
    fallback_when_gate_off: z.string().optional(),
    guidelines_block: z.string().optional(),
  })
  .passthrough()

const dialogueContextSchema = z.union([
  z.enum(["greeting", "gift", "idle"]),
  z.string().regex(/^quest:[a-z][a-z0-9]*(-[a-z0-9]+)*$/),
  z.string().regex(/^romance:[a-z][a-z0-9]*(-[a-z0-9]+)*$/),
])

export const dialogueRecordSchema = z
  .object({
    id: kebabIdSchema,
    npc_id: kebabIdSchema,
    context: dialogueContextSchema,
    conditions: dialogueConditionsSchema.optional(),
    lines: z.array(dialogueLineSchema).min(1),
    rating: contentRatingSchema,
    /** PG-13 fallback copy when mature gating is off (Sage harbor mature trees). */
    pg13_base: z.union([pg13BaseSchema, kebabIdSchema]).optional(),
    /** Rivervale mature trees: id of a separate pg13 dialogue record. */
    pg13_fallback_id: kebabIdSchema.optional(),
    requires_pg13_base: z.boolean().optional(),
    consent: z
      .object({
        check_in: z.string().optional(),
        choices: z.array(z.string()).optional(),
        decline_penalty: z.string().optional(),
      })
      .passthrough()
      .optional(),
    text_only: z.literal(true).optional(),
    characters_min_age: z.literal(21).optional(),
    image_guidance: z.string().optional(),
    explicit_cadence: explicitCadenceSchema.optional(),
    geo_block: matureGeoBlockSchema.optional(),
    fallback_when_geo_blocked: z.string().optional(),
  })
  .passthrough()

export const dialogueBatchSchema = z.array(dialogueRecordSchema)

export type ContentRating = z.infer<typeof contentRatingSchema>
export type QuestRecord = z.infer<typeof questRecordSchema>
export type ItemRecord = z.infer<typeof itemRecordSchema>
export type LocationRecord = z.infer<typeof locationRecordSchema>
export type DialogueRecord = z.infer<typeof dialogueRecordSchema>