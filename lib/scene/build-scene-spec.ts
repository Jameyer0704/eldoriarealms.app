import { resolveEffectiveContentMode } from "@/lib/ai/content-mode"
import { isSteamyImageEligible, type SteamyImageEligibilityInput } from "@/lib/ai/mature-images"
import { locationSlugForId, type LocationPlateVariant } from "@/lib/art/eldoria-plates"
import { locationPlateVariant } from "@/lib/art/eldoria-plates"
import type { CharacterAppearance } from "@/lib/game/appearance"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"
import type { StoryMemory } from "@/lib/game/story-memory"
import { readWorldClock } from "@/lib/game/world-clock"
import { readCanonHeroineV2, readCanonWorldV2 } from "@/lib/scene/canon-v2"
import { presentNpcIdsFromMemory } from "@/lib/scene/npc-present"
import { deriveCharacterMood, deriveScenePose } from "@/lib/scene/pose-mood"
import {
  buildPlayerReferenceSheet,
  loadBuiltinReferenceSheets,
  pickOutfitSetForTier,
  refSheetSlugForNpcId,
} from "@/lib/scene/reference-sheets"
import type { SceneCharacter, SceneCharacterPosition, SceneSpec, SceneTier } from "@/lib/scene/types"

export type BuildSceneSpecInput = {
  memory: StoryMemory
  playerSavedLocation?: string | null
  appearance?: CharacterAppearance | null
  equippedStoryItemIds?: string[]
  turnCount?: number
  mature: SteamyImageEligibilityInput
  aspect?: "4:5" | "16:9"
  combat?: SceneSpec["combat"]
  playerDamagedThisTurn?: boolean
  lastBondEventByNpc?: Record<string, string>
  /** When input blocklist or plan downgrades art tier, force outfits/prompts to match. */
  tierOverride?: SceneTier
}

function positionForIndex(index: number, total: number): SceneCharacterPosition {
  if (total <= 1) return "center"
  if (index === 0) return "left"
  if (index === total - 1) return "right"
  return "center"
}

function resolveTier(mature: SteamyImageEligibilityInput): SceneTier {
  const isAdult = !mature.isGuest && mature.isAdult
  const effectiveMature =
    resolveEffectiveContentMode({
      sessionContentMode: mature.sessionContentMode,
      isAdult,
    }) === "mature"
  if (!effectiveMature) return "pg13"
  return isSteamyImageEligible(mature) ? "steamy" : "pg13"
}

function resolveLocation(memory: StoryMemory, playerSavedLocation?: string | null): {
  locationId: LocationId | string
  locationSlug: string
} {
  const world = readCanonWorldV2(memory)
  const fromCanon = world.currentLocationId
  if (fromCanon) {
    const slug = locationSlugForId(fromCanon)
    return { locationId: fromCanon, locationSlug: slug }
  }
  const fromPlayer = resolveLocationId(playerSavedLocation ?? undefined)
  if (fromPlayer) {
    return { locationId: fromPlayer, locationSlug: locationSlugForId(fromPlayer) }
  }
  const fromScene = resolveLocationId(memory.scene.where)
  if (fromScene) {
    return { locationId: fromScene, locationSlug: locationSlugForId(fromScene) }
  }
  return { locationId: "loc_harbor_docks", locationSlug: locationSlugForId("loc_harbor_docks") }
}

export function buildSceneSpec(input: BuildSceneSpecInput): SceneSpec {
  const { memory } = input
  const world = readCanonWorldV2(memory)
  const heroine = readCanonHeroineV2(memory)
  const clock = world.clock ?? readWorldClock(memory as unknown as Record<string, unknown>)
  const tier = input.tierOverride ?? resolveTier(input.mature)
  const { locationId, locationSlug } = resolveLocation(memory, input.playerSavedLocation)
  const dead = new Set((world.deadNpcIds ?? []).map((id) => id.toLowerCase()))
  let presentIds = presentNpcIdsFromMemory(memory)
    .filter((id) => !dead.has(id.toLowerCase()))
    .sort((a, b) => a.localeCompare(b))

  if (presentIds.length > 3) {
    presentIds = presentIds.slice(0, 3)
  }

  const sheets = loadBuiltinReferenceSheets()
  const activeWounds =
    heroine.wounds?.filter((w) => !w.healed).map((w) => w.label) ?? []

  const characters: SceneCharacter[] = []
  const includePlayer = true
  if (includePlayer && input.appearance) {
    const playerSheet = buildPlayerReferenceSheet(input.appearance)
    const outfit =
      input.equippedStoryItemIds && input.equippedStoryItemIds.length > 0
        ? pickOutfitSetForTier(playerSheet, tier, "equipped")
        : pickOutfitSetForTier(playerSheet, tier, "default")
    characters.push({
      id: "player",
      refSheetId: playerSheet.slug,
      outfitSet: outfit.key,
      pose: deriveScenePose({
        beat: memory.scene.beat,
        tier,
        combatActive: input.combat?.active,
        playerDamagedThisTurn: input.playerDamagedThisTurn,
        bondEventKind: null,
        stage: undefined,
      }),
      mood: "neutral",
      visibleWounds: activeWounds.length > 0 ? activeWounds : undefined,
      position: "center",
    })
  }

  for (const npcId of presentIds) {
    const slug = refSheetSlugForNpcId(npcId, sheets)
    if (!slug) continue
    const sheet = sheets[slug]
    const npc = memory.npcs.find((n) => n.id === npcId)
    const outfit = pickOutfitSetForTier(sheet, tier, sheet.defaultOutfit)
    characters.push({
      id: npcId,
      refSheetId: slug,
      outfitSet: outfit.key,
      pose: deriveScenePose({
        beat: memory.scene.beat,
        tier,
        combatActive: input.combat?.active,
        playerDamagedThisTurn: false,
        bondEventKind: input.lastBondEventByNpc?.[npcId] ?? null,
        stage: npc?.stage,
      }),
      mood: deriveCharacterMood({
        stage: npc?.stage,
        lastBondEvent: input.lastBondEventByNpc?.[npcId] ?? null,
      }),
      position: "background",
    })
  }

  const ordered = characters.sort((a, b) => a.id.localeCompare(b.id))
  ordered.forEach((c, i) => {
    c.position = positionForIndex(i, ordered.length)
  })

  const turn =
    world.clock?.turnCount ??
    input.turnCount ??
    (memory.lastTurn ? 1 : 0)

  const plateBucket: LocationPlateVariant = locationPlateVariant(
    String(locationId),
    clock.time,
  )
  void plateBucket

  return {
    version: 1,
    turn,
    locationId,
    locationSlug,
    roomId: world.currentRoomId,
    timeOfDay: clock.time,
    day: clock.day,
    characters: ordered,
    mood: { tension: memory.scene.tension, beat: memory.scene.beat },
    combat: input.combat,
    tier,
    aspect: input.aspect ?? "16:9",
  }
}