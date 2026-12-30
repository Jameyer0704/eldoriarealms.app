import fs from "node:fs"
import path from "node:path"
import { z } from "zod"
import {
  dialogueBatchSchema,
  dialogueRecordSchema,
  itemBatchSchema,
  itemRecordSchema,
  locationBatchSchema,
  locationRecordSchema,
  questBatchSchema,
  questRecordSchema,
  type ContentRating,
  type DialogueRecord,
  type ItemRecord,
  type LocationRecord,
  type QuestRecord,
} from "./schemas"

import harborDialogueConditions from "@/content/eldoria/dialogue-conditions/harbor11.json"

export type AuthoredContentKind = "quests" | "items" | "locations" | "dialogue"

export type RatedRecord = { id: string; rating: ContentRating }

export type LoadAuthoredOptions = {
  /** Defaults to `<cwd>/content/eldoria`. */
  contentRoot?: string
  /** When true, validate ids referenced across quest/item/location/dialogue batches. */
  strictCrossRefs?: boolean
}

const KIND_DIRS: Record<AuthoredContentKind, string> = {
  quests: "quests",
  items: "items",
  locations: "locations",
  dialogue: "dialogue",
}

const DEFAULT_CONTENT_ROOT = path.join(process.cwd(), "content", "eldoria")

/** Location ids referenced before their batch lands; empty when the graph is complete. */
export const PROVISIONAL_LOCATION_IDS = new Set<string>()

/** Forward refs not yet in shipped batches (validated but allowed under strict load). */
export const PENDING_REFS = new Set<string>()

/**
 * Directed location edges allowed to be one-way until Sage patches upstream batches.
 * Keys are `from->to`.
 */
export const KNOWN_ONE_WAY_LOCATION_EDGES = new Set<string>([
  "loc-cider-cellar->loc-rivervale-quays",
  "loc-llerivalen->loc-lantern-bridge",
  /** Sage batch-06: Ironspire lists the entry road without a matching return on emberforge-road. */
  "loc-ironspire->emberforge-road",
])

function resolveContentRoot(options?: LoadAuthoredOptions): string {
  return options?.contentRoot ?? DEFAULT_CONTENT_ROOT
}

function readJsonBatches<T>(
  kindDir: string,
  batchSchema: z.ZodType<T[]>,
  recordLabel: string,
  onInvalid?: (source: string, error: unknown) => void,
): T[] {
  if (!fs.existsSync(kindDir)) {
    return []
  }

  const files = fs
    .readdirSync(kindDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".json"))
    .map((d) => d.name)
    .sort()

  const records: T[] = []
  const seenIds = new Map<string, string>()

  for (const fileName of files) {
    const filePath = path.join(kindDir, fileName)
    let parsed: unknown
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
    } catch (cause) {
      if (onInvalid) {
        onInvalid(fileName, cause)
        continue
      }
      throw new Error(
        `Invalid JSON in ${recordLabel} batch ${fileName}: ${cause instanceof Error ? cause.message : String(cause)}`,
      )
    }

    // The play board can use the valid siblings of a malformed location.
    // Validation tools and all other content loads still reject a bad batch.
    const batch = batchSchema.safeParse(parsed)
    let rows: T[]
    if (batch.success) {
      rows = batch.data
    } else {
      if (!onInvalid) {
        throw new Error(
          `Validation failed for ${recordLabel} batch ${fileName}: ${batch.error.message}`,
        )
      }
      if (!Array.isArray(parsed)) {
        onInvalid(fileName, batch.error)
        continue
      }
      rows = parsed.flatMap((row, index) => {
        const one = batchSchema.safeParse([row])
        if (one.success) return one.data
        onInvalid(`${fileName}:${index}`, one.error)
        return []
      })
    }
    for (const record of rows) {
      const id = (record as { id: string }).id
      const prev = seenIds.get(id)
      if (prev) {
        const error = new Error(
          `Duplicate ${recordLabel} id "${id}" in ${fileName} (already defined in ${prev})`,
        )
        if (!onInvalid) throw error
        onInvalid(fileName, error)
        continue
      }
      seenIds.set(id, fileName)
      records.push(record)
    }
  }

  return records
}

function collectQuestRefs(quests: QuestRecord[]) {
  const issues: string[] = []
  const questIds = new Set(quests.map((q) => q.id))

  for (const quest of quests) {
    for (const prereq of [...(quest.prereq_quest_ids ?? []), ...(quest.soft_prereq_quest_ids ?? [])]) {
      if (!questIds.has(prereq)) {
        issues.push(`quest "${quest.id}" prereq references missing quest "${prereq}"`)
      }
    }
  }

  return issues
}

function collectCrossKindIssues(input: {
  quests: QuestRecord[]
  items: ItemRecord[]
  locations: LocationRecord[]
  dialogue: DialogueRecord[]
}): string[] {
  const issues: string[] = []
  const questIds = new Set(input.quests.map((q) => q.id))
  const itemIds = new Set(input.items.map((i) => i.id))
  const locationIds = new Set(input.locations.map((l) => l.id))

  issues.push(...collectQuestRefs(input.quests))

  for (const quest of input.quests) {
    for (const step of quest.steps) {
      if (!step.location_id) continue
      if (PROVISIONAL_LOCATION_IDS.has(step.location_id)) continue
      if (!locationIds.has(step.location_id)) {
        issues.push(
          `quest "${quest.id}" step "${step.id}" references missing location "${step.location_id}"`,
        )
      }
    }
    for (const itemId of quest.rewards?.item_ids ?? []) {
      if (!itemIds.has(itemId)) {
        issues.push(`quest "${quest.id}" rewards reference missing item "${itemId}"`)
      }
    }
    for (const unlockId of quest.rewards?.unlocks ?? []) {
      if (typeof unlockId !== "string") continue
      if (PENDING_REFS.has(unlockId)) continue
      if (locationIds.has(unlockId)) continue
      if (!unlockId.startsWith("loc-")) continue
      issues.push(
        `quest "${quest.id}" rewards unlocks references missing location "${unlockId}"`,
      )
    }
  }

  for (const item of input.items) {
    if (!item.drop_from) continue
    if (item.drop_from.startsWith("boss-")) continue
    if (PROVISIONAL_LOCATION_IDS.has(item.drop_from)) continue
    if (!locationIds.has(item.drop_from) && !questIds.has(item.drop_from)) {
      issues.push(
        `item "${item.id}" drop_from "${item.drop_from}" is not a known location or quest id`,
      )
    }
  }

  for (const location of input.locations) {
    if (location.parent_id && !locationIds.has(location.parent_id)) {
      issues.push(
        `location "${location.id}" parent_id references missing location "${location.parent_id}"`,
      )
    }
    for (const conn of location.connection_ids ?? []) {
      if (!locationIds.has(conn)) {
        issues.push(
          `location "${location.id}" connection_ids references missing location "${conn}"`,
        )
      }
    }
  }

  for (const line of input.dialogue) {
    if (line.context.startsWith("quest:")) {
      const questId = line.context.slice("quest:".length)
      if (!questIds.has(questId)) {
        issues.push(
          `dialogue "${line.id}" context references missing quest "${questId}"`,
        )
      }
    }
  }

  return issues
}

function maybeAssertStrictCrossRefs(
  kind: AuthoredContentKind,
  options: LoadAuthoredOptions | undefined,
  contentRoot: string,
  loaded: {
    quests?: QuestRecord[]
    items?: ItemRecord[]
    locations?: LocationRecord[]
    dialogue?: DialogueRecord[]
  },
) {
  if (!options?.strictCrossRefs) return

  const quests =
    loaded.quests ??
    readJsonBatches(
      path.join(contentRoot, KIND_DIRS.quests),
      questBatchSchema,
      "quest",
    )
  const items =
    loaded.items ??
    readJsonBatches(path.join(contentRoot, KIND_DIRS.items), itemBatchSchema, "item")
  const locations =
    loaded.locations ??
    readJsonBatches(
      path.join(contentRoot, KIND_DIRS.locations),
      locationBatchSchema,
      "location",
    )
  const dialogue =
    loaded.dialogue ??
    readJsonBatches(
      path.join(contentRoot, KIND_DIRS.dialogue),
      dialogueBatchSchema,
      "dialogue",
    )

  const issues = collectCrossKindIssues({ quests, items, locations, dialogue }).filter(
    (issue) => !isProvisionalCrossRefWarning(issue),
  )
  if (issues.length > 0) {
    throw new Error(
      `Cross-reference validation failed while loading ${kind}: ${issues.join("; ")}`,
    )
  }
}

function isProvisionalCrossRefWarning(issue: string): boolean {
  for (const locId of PROVISIONAL_LOCATION_IDS) {
    if (issue.includes(`"${locId}"`)) return true
  }
  for (const pendingId of PENDING_REFS) {
    if (issue.includes(`"${pendingId}"`)) return true
  }
  return false
}

/** Returns strict cross-ref issues that are not provisional (known graph gaps). */
export function collectStrictCrossRefIssues(input: {
  quests: QuestRecord[]
  items: ItemRecord[]
  locations: LocationRecord[]
  dialogue: DialogueRecord[]
}): string[] {
  return collectCrossKindIssues(input).filter((issue) => !isProvisionalCrossRefWarning(issue))
}

function collectLocationEdgeTargets(location: LocationRecord): string[] {
  const targets = new Set<string>(location.connection_ids ?? [])
  const connections = (
    location as LocationRecord & { connections?: { to?: string }[] }
  ).connections
  for (const edge of connections ?? []) {
    if (typeof edge?.to === "string" && edge.to.length > 0) {
      targets.add(edge.to)
    }
  }
  return [...targets]
}

function locationConnectsBackTo(target: LocationRecord, sourceId: string): boolean {
  return collectLocationEdgeTargets(target).includes(sourceId)
}

/** Lists directed connection edges that lack a matching return `connection_ids` entry. */
export function collectNonReciprocalConnectionIssues(locations: LocationRecord[]): string[] {
  const byId = new Map(locations.map((loc) => [loc.id, loc]))
  const issues: string[] = []

  for (const loc of locations) {
    for (const targetId of collectLocationEdgeTargets(loc)) {
      const target = byId.get(targetId)
      if (!target) {
        if (PENDING_REFS.has(targetId)) continue
        issues.push(`location "${loc.id}" connection_ids references missing location "${targetId}"`)
        continue
      }
      const edgeKey = `${loc.id}->${targetId}`
      if (!locationConnectsBackTo(target, loc.id) && !KNOWN_ONE_WAY_LOCATION_EDGES.has(edgeKey)) {
        issues.push(
          `location "${loc.id}" connects to "${targetId}" but "${targetId}" does not connect back`,
        )
      }
    }
  }

  return issues
}

/** Count authored records whose top-level `rating` is mature (PG-13 loader filter). */
export function countMatureRatedRecords(input: {
  quests: QuestRecord[]
  items: ItemRecord[]
  locations: LocationRecord[]
  dialogue: DialogueRecord[]
}): number {
  const all: RatedRecord[] = [
    ...input.quests,
    ...input.items,
    ...input.locations,
    ...input.dialogue,
  ]
  return all.filter((record) => record.rating === "mature").length
}

export function loadAuthoredQuests(options?: LoadAuthoredOptions): QuestRecord[] {
  const contentRoot = resolveContentRoot(options)
  const quests = readJsonBatches(
    path.join(contentRoot, KIND_DIRS.quests),
    questBatchSchema,
    "quest",
  )
  maybeAssertStrictCrossRefs("quests", options, contentRoot, { quests })
  return quests
}

export function loadAuthoredItems(options?: LoadAuthoredOptions): ItemRecord[] {
  const contentRoot = resolveContentRoot(options)
  const items = readJsonBatches(
    path.join(contentRoot, KIND_DIRS.items),
    itemBatchSchema,
    "item",
  )
  maybeAssertStrictCrossRefs("items", options, contentRoot, { items })
  return items
}

export function loadAuthoredLocations(
  options?: LoadAuthoredOptions & { onInvalidLocation?: (source: string, error: unknown) => void },
): LocationRecord[] {
  const contentRoot = resolveContentRoot(options)
  const locations = readJsonBatches(
    path.join(contentRoot, KIND_DIRS.locations),
    locationBatchSchema,
    "location",
    options?.onInvalidLocation,
  )
  maybeAssertStrictCrossRefs("locations", options, contentRoot, { locations })
  return locations
}

export function loadAuthoredDialogue(options?: LoadAuthoredOptions): DialogueRecord[] {
  const contentRoot = resolveContentRoot(options)
  const dialogue = readJsonBatches(
    path.join(contentRoot, KIND_DIRS.dialogue),
    dialogueBatchSchema,
    "dialogue",
  )
  // Sage's Harbor batch can land independently; an inline condition takes precedence.
  const defaults = new Map<string, string>(Object.entries(harborDialogueConditions))
  const conditioned = dialogue.map((row) => {
    const questId = defaults.get(row.id)
    if (
      !questId ||
      (row.context !== "greeting" && row.context !== "idle") ||
      (row.conditions && Object.hasOwn(row.conditions, "hide_when_quest_complete"))
    )
      return row
    return {
      ...row,
      conditions: { ...row.conditions, hide_when_quest_complete: questId },
    }
  })
  maybeAssertStrictCrossRefs("dialogue", options, contentRoot, { dialogue: conditioned })
  return conditioned
}

export function filterByContentRating<T extends RatedRecord>(
  records: T[],
  allowMature: boolean,
): T[] {
  if (allowMature) return [...records]
  return records.filter((record) => record.rating !== "mature")
}

export {
  questRecordSchema,
  itemRecordSchema,
  locationRecordSchema,
  dialogueRecordSchema,
}
