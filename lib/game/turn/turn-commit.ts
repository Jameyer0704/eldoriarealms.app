import "server-only"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, inventory, players } from "@/lib/db/schema"
import { catalogItemById } from "@/lib/game/items/catalog"
import { lookupItem } from "@/lib/content/items"
import { storyItemById } from "@/lib/content/story-items"
import { buildStoryInventoryProperties } from "@/lib/game/story-item-inventory"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { creditQuestCompletions } from "@/lib/game/quests/completion-credit"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { journalPinView } from "@/lib/game/quests/journal-pin"
import { resolveLocationId } from "@/lib/game/locations"
import { sameLocationId } from "@/lib/game/location-id"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import {
  commitResolvedExploreArrival,
  type ResolvedExploreArrival,
} from "@/lib/game/explore/travel-resolve"
import { presentNpcIdsFromMemory } from "@/lib/game/turn/turn-intent"
import { commitAtmosphere, locationLabelFor, travelRefusal } from "@/lib/game/turn/turn-travel"
import type { AuthoritativeTurnFacts, TurnIntent, TurnStateDelta } from "@/lib/game/turn/types"
import { CANONICAL_CLASSES } from "@/lib/game/content"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { slotsForLevel } from "@/lib/game/spell-slots"

function memoryFromRaw(raw: Record<string, unknown> | null | undefined): StoryMemory {
  return storyMemoryFromDb(raw, createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }))
}

function canonicalItemId(id: string): string {
  return normalizeExploreItemId(id)
}

async function grantCommittedItems(playerId: string, itemIds: string[]): Promise<string[]> {
  const gained: string[] = []
  if (!itemIds.length) return gained
  const owned = await db.select().from(inventory).where(eq(inventory.player_id, playerId))
  for (const rawId of itemIds) {
    const id = canonicalItemId(rawId)
    const story = storyItemById(id)
    const catalog = catalogItemById(id) ?? catalogItemById(id.replaceAll("_", "-"))
    const library = lookupItem(id)
    const name = story?.name ?? catalog?.name ?? library?.name
    if (!name) continue
    const existing = owned.find((row) => {
      const props = row.properties as Record<string, unknown> | null
      return props?.storyItemId === id || row.item_name === name
    })
    if (existing) continue
    await db.insert(inventory).values({
      player_id: playerId,
      item_name: name,
      item_type: story ? "gear" : (library?.itemType ?? "misc"),
      description: story?.story ?? catalog?.description ?? library?.sensory ?? name,
      quantity: 1,
      is_equipped: false,
      properties: story ? buildStoryInventoryProperties(id) : { catalogItemId: id },
    })
    gained.push(name)
  }
  return gained
}

function markLootTaken(memory: Record<string, unknown>, hotspotId: string | undefined): Record<string, unknown> {
  if (!hotspotId) return memory
  const explore = parseExploreState(memory.explore)
  if (explore.takenLoot.includes(hotspotId)) return memory
  return {
    ...memory,
    explore: { ...explore, takenLoot: [...explore.takenLoot, hotspotId] },
  }
}

function withHeldItems(memory: Record<string, unknown>, itemIds: string[]): Record<string, unknown> {
  const held = Array.isArray(memory.heldItemIds) ? memory.heldItemIds.map(String) : []
  const next = [...held]
  for (const id of itemIds) {
    const canonical = canonicalItemId(id)
    if (!next.includes(canonical)) next.push(canonical)
  }
  return { ...memory, heldItemIds: next.slice(-24) }
}

export async function commitAuthoritativeTurn(input: {
  sessionId: string
  playerId: string
  playerLocation: string
  memory: Record<string, unknown>
  intent: TurnIntent
  arrival?: ResolvedExploreArrival
}): Promise<TurnStateDelta> {
  let memory = { ...input.memory }
  const previousLabel = locationLabelFor(
    resolveLocationId(input.playerLocation) ?? input.playerLocation,
    input.playerLocation,
  )
  let locationLabel = previousLabel
  const gained: string[] = []

  if (input.arrival || input.intent.kind === "travel") {
    const arrival = input.arrival ?? (input.intent.destinationId
      ? {
          verb: "travel" as const,
          fromLocationId: resolveLocationId(input.playerLocation) ?? input.playerLocation,
          toLocationId: input.intent.destinationId,
          mode: "walk" as const,
        }
      : undefined)
    if (arrival?.toLocationId) {
      const refused = travelRefusal(memory, input.playerLocation, arrival.toLocationId)
      if (refused) {
        return {
          intent: input.intent,
          facts: emptyFacts(memory, previousLabel, input.intent),
          memory,
          locationLabel: previousLabel,
          refused,
        }
      }
    }
    if (arrival) {
      const next = commitResolvedExploreArrival(memory, arrival)
      const arrivedId =
        (next.world && typeof next.world === "object"
          ? String((next.world as Record<string, unknown>).currentLocationId ?? "")
          : "") || ""
      if (arrival.toLocationId) {
        const dest = resolveLocationId(arrival.toLocationId) ?? arrival.toLocationId
        const now = resolveLocationId(arrivedId) ?? arrivedId
        if (dest && now && dest !== now && !sameLocationId(dest, now)) {
          return {
            intent: input.intent,
            facts: emptyFacts(memory, previousLabel, input.intent),
            memory,
            locationLabel: previousLabel,
            refused: "That way is not open yet.",
          }
        }
      }
      memory = next
      locationLabel = locationLabelFor(arrivedId || input.intent.destinationId || "", previousLabel)
    }
  }

  if (input.intent.pickupItemIds.length) {
    memory = markLootTaken(memory, input.intent.pickupHotspotId)
    memory = withHeldItems(memory, input.intent.pickupItemIds)
    gained.push(...(await grantCommittedItems(input.playerId, input.intent.pickupItemIds)))
  }

  const locationId =
    resolveLocationId(
      (memory.world && typeof memory.world === "object"
        ? String((memory.world as Record<string, unknown>).currentLocationId ?? "")
        : "") || locationLabel,
    ) ??
    resolveLocationId(input.playerLocation) ??
    "loc_harbor_docks"

  let atmosphere = commitAtmosphere(memory, locationId)
  memory = atmosphere.memory

  const parsed = memoryFromRaw(memory)
  const settled = settleAuthoredTurnOnSave(parsed, {
    locationId,
    turn: parsed.facts?.length ?? 0,
    presentNpcIds: presentNpcIdsFromMemory(parsed),
    storyItemIds: parsed.heldItemIds ?? [],
    flags: readQuestFlags(parsed),
    timeOfDay: parsed.scene?.timeOfDay,
    lastChoiceText: input.intent.action,
    ...(input.intent.interactedNpcId ? { interactedNpcId: input.intent.interactedNpcId } : {}),
  })
  const credited = creditQuestCompletions(settled.memory, settled.completions)
  atmosphere = commitAtmosphere(
    {
      ...memory,
      ...(credited.memory as unknown as Record<string, unknown>),
    },
    locationId,
  )
  memory = atmosphere.memory
  if (settled.itemGrants.length) {
    const questIds = settled.itemGrants.map((item) => item.id)
    memory = withHeldItems(memory, questIds)
    gained.push(...(await grantCommittedItems(input.playerId, questIds)))
  }

  const pin = journalPinView(memory)
  const progress = readQuestProgress(memory)[0]
  const facts: AuthoritativeTurnFacts = {
    locationId,
    locationLabel,
    timeOfDay: atmosphere.atmosphere.timeOfDay,
    weather: atmosphere.atmosphere.weather,
    lighting: atmosphere.atmosphere.lighting,
    inventory: { gained, lost: [] },
    questStep: pin.questId ? `${pin.questId}:${progress?.currentStepIds[0] ?? pin.nextObjective ?? ""}` : progress?.currentStepIds[0],
    questObjective: pin.nextObjective,
    interactedNpcId: input.intent.interactedNpcId,
    presentNpcIds: presentNpcIdsFromMemory(memoryFromRaw(memory)),
  }

  await db
    .update(gameSessions)
    .set({ story_memory: memory, updated_at: new Date() })
    .where(eq(gameSessions.id, input.sessionId))
  await db
    .update(players)
    .set({ location: locationLabel, updated_at: new Date() })
    .where(and(eq(players.id, input.playerId), eq(players.session_id, input.sessionId)))
  if (credited.xp > 0 || credited.gold > 0) {
    await applyQuestRewards(input.playerId, credited.xp, credited.gold)
  }

  return { intent: input.intent, facts, memory, locationLabel }
}

async function applyQuestRewards(playerId: string, xpGain: number, goldGain: number): Promise<void> {
  const [live] = await db.select().from(players).where(eq(players.id, playerId)).limit(1)
  if (!live) return
  let level = live.level
  const xp = live.experience_points + xpGain
  let hp = live.hit_points
  let maxHp = live.max_hit_points
  let slots = { ...((live.spell_slots ?? {}) as Record<string, number>) }
  let slotsMax = { ...((live.spell_slots_max ?? {}) as Record<string, number>) }
  while (shouldLevelUp(level, xp)) {
    const newLevel = level + 1
    const classHitDie = CANONICAL_CLASSES[live.character_class?.toLowerCase() ?? ""]?.hitDie ?? 10
    const hpIncrease = rollHitPointIncrease(live.constitution ?? 10, classHitDie)
    const newMaxSlots = slotsForLevel(live.character_class ?? "", newLevel)
    const nextSlots: Record<string, number> = {}
    for (const [lvl, max] of Object.entries(newMaxSlots)) {
      const gainedSlots = max - (slotsMax[lvl] ?? 0)
      nextSlots[lvl] = Math.min(max, Math.max(0, (slots[lvl] ?? 0) + Math.max(0, gainedSlots)))
    }
    level = newLevel
    hp += hpIncrease
    maxHp += hpIncrease
    slots = nextSlots
    slotsMax = newMaxSlots
  }
  await db
    .update(players)
    .set({
      experience_points: xp,
      gold: live.gold + goldGain,
      level,
      hit_points: hp,
      max_hit_points: maxHp,
      spell_slots: slots,
      spell_slots_max: slotsMax,
      updated_at: new Date(),
    })
    .where(eq(players.id, playerId))
}

function emptyFacts(
  memory: Record<string, unknown>,
  locationLabel: string,
  intent: TurnIntent,
): AuthoritativeTurnFacts {
  const clock = commitAtmosphere(memory, locationLabel)
  return {
    locationId: resolveLocationId(locationLabel) ?? locationLabel,
    locationLabel,
    timeOfDay: clock.atmosphere.timeOfDay,
    weather: clock.atmosphere.weather,
    lighting: clock.atmosphere.lighting,
    inventory: { gained: [], lost: [] },
    interactedNpcId: intent.interactedNpcId,
    presentNpcIds: [],
  }
}
