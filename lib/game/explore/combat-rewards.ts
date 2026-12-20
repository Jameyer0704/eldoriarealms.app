import { bossById } from "@/lib/game/bosses/catalog"
import { catalogItemById } from "@/lib/game/items/catalog"
import { rollLootItemId, type Rng } from "@/lib/game/items/loot"
import { resolveLocationId } from "@/lib/game/locations"
import { xpForAward } from "@/lib/game/progression"
import type { ExploreScene } from "./schema"
import type { ExploreCombatPhase } from "./combat-types"

// Only encounters with authored opponents have a one-time reward.
export const ENCOUNTER_REWARDS = {
  "loc-harbor-docks": { xp: 100, gold: 8 },
  "loc-harbor-vaults": { xp: 300, gold: 35 },
  "loc-privy-vault": { xp: 350, gold: 45 },
  "loc-blackmere-battlements": { xp: 400, gold: 60 },
  "loc-magma-crucibles": { xp: 450, gold: 70 },
  "loc-briar-queens-court": { xp: 450, gold: 70 },
  "loc-sunken-dais": { xp: 550, gold: 100 },
} as const

export type EncounterLocation = keyof typeof ENCOUNTER_REWARDS

export function encounterLocation(location: string | null): EncounterLocation | null {
  if (!location) return null
  const name = location
    .trim()
    .toLowerCase()
    .replace(/^the /, "")
    .replace(/['’]/g, "")
    .replace(/[ _]+/g, "-")
  const id = name.startsWith("loc-") ? name : `loc-${name}`
  if (Object.hasOwn(ENCOUNTER_REWARDS, id)) return id as EncounterLocation
  return resolveLocationId(location) === "loc_harbor_docks" ? "loc-harbor-docks" : null
}

export function encounterFlag(scene: ExploreScene) {
  const bossId = scene.combat?.bossId
  return bossId
    ? bossById(bossId)?.storyFlags[0]
    : scene.locationId === "loc-harbor-docks"
      ? "dock_thug_done"
      : undefined
}

export function victoryReward(
  combat: ExploreCombatPhase,
  scene: ExploreScene,
  level: number,
  rng: Rng,
) {
  const location = encounterLocation(scene.locationId)
  const flag = encounterFlag(scene)
  const opponents = combat.fighters.filter((f) => f.team === "enemy")
  const won =
    combat.status === "victory" && opponents.length > 0 && opponents.every((f) => f.hp === 0)
  if (!won || !location || !flag || combat.locationId !== scene.locationId) {
    throw new Error("INVALID_VICTORY")
  }
  const reward = ENCOUNTER_REWARDS[location]
  const boss = scene.combat?.bossId ? bossById(scene.combat.bossId) : undefined
  const drops = boss?.dropItemIds ?? [rollLootItemId(rng, { regionId: scene.region, level })]
  const items = drops.map((id) => {
    const item = id && catalogItemById(id)
    if (!item) throw new Error("MISSING_ENCOUNTER_DROP")
    return item
  })
  const xp = xpForAward(level, reward.xp, combat.difficultyMode)
  const message = [xp && `${xp} XP`, `${reward.gold} gp`, ...items.map((item) => item.name)]
    .filter(Boolean)
    .join(" · ")
  return { flag, xp, gold: reward.gold, items, message }
}
