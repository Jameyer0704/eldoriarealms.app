import { expect, it } from "vitest"
import { classCombatProfile } from "@/lib/game/combat-balance"
import { CANONICAL_CLASSES } from "@/lib/game/content/classes"
import type { DifficultyMode } from "@/lib/game/difficulty"
import {
  activeFighter,
  COMBAT_END_TURN_CHOICE,
  combatPath,
  defaultPlayerCellForScene,
  inAttackRange,
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
  stanceBonus,
  startExploreCombat,
} from "@/lib/game/explore/combat-index"
import {
  ENCOUNTER_REWARDS,
  encounterLocation,
  victoryReward,
} from "@/lib/game/explore/combat-rewards"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { aliasLocationId } from "@/lib/game/location-id"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { type ExploreScene, isWalkableCell } from "@/lib/game/explore/schema"

const scenes = serializeExploreScenesPack()
const classes = Object.keys(CANONICAL_CLASSES)
const docks = getExploreSceneByLocationId("loc-harbor-docks")!
const korr = getExploreSceneByLocationId("loc-blackmere-battlements")!

function start(
  scene: ExploreScene,
  cls: string,
  level: number,
  mode: DifficultyMode,
  seed: number,
) {
  const { hp, ac, cantrip } = classCombatProfile(cls, level)
  return startExploreCombat(
    {
      sessionId: "s",
      locationId: scene.locationId,
      source: "spawn",
      clientTurn: 0,
      seed: "arena-" + seed,
      playerCell: defaultPlayerCellForScene(scene),
      enemyIds: [],
      difficultyMode: mode,
      hero: {
        character_name: "Hero",
        character_class: cls,
        level,
        armor_class: ac,
        max_hit_points: hp,
        hit_points: hp,
        dexterity: ["monk", "ranger", "rogue"].includes(cls) ? 16 : 14,
        strength: cantrip ? 10 : 16,
        intelligence: 16,
        wisdom: 16,
        charisma: 16,
      },
    },
    scene,
  ).combat
}

// Follow the same action budget and paths as the board. Take a matching stance when available.
function winRate(
  scene: ExploreScene,
  cls: string,
  level: number,
  mode: DifficultyMode,
  count: number,
) {
  let wins = 0
  for (let seed = 1; seed <= count; seed++) {
    let combat = start(scene, cls, level, mode, seed)
    for (let step = 0; combat.status === "active" && step < 160; step++) {
      const actor = activeFighter(combat)!
      if (actor.team === "enemy") {
        combat = resolveExploreCombatEnemyTurn(combat, scene.walkable).combat!
        continue
      }
      const enemy = combat.fighters[1]
      const inRange = inAttackRange(scene.walkable, actor.cell, enemy.cell, actor.cantrip ? 6 : 1)
      const ready = combat.actionRemaining || combat.extraAttacksRemaining
      const verb = !ready
        ? "wait"
        : inRange
          ? actor.cantrip
            ? "cast"
            : "attack"
          : combat.movementRemaining
            ? "move"
            : "wait"
      const choiceId =
        verb === "wait"
          ? COMBAT_END_TURN_CHOICE
          : ["boss_stance_risk", "boss_stance_wit", "boss_stance_heart"].find((id) =>
              stanceBonus(combat, enemy, id),
            )
      const result = resolveExploreCombatAction(
        {
          combat,
          contentMode: "standard",
          action: {
            id: "move",
            sessionId: "s",
            source: "combat",
            clientTurn: 1,
            verb,
            choiceId,
            target: { kind: "enemy", id: enemy.id },
          },
        },
        scene.walkable,
      )
      if (!result.combat) throw new Error(result.narrationHint)
      combat = result.combat
    }
    if (combat.status === "active") throw new Error("Unfinished encounter")
    if (combat.status === "victory") wins++
  }
  return wins / count
}

it.each(Object.keys(ENCOUNTER_REWARDS))(
  "provides a reachable arena and valid catalog reward at %s",
  (id) => {
    const scene = getExploreSceneByLocationId(id)!
    expect(scenes[aliasLocationId(id) ?? id.replaceAll("-", "_")].walkable).toEqual(scene.walkable)
    const combat = start(scene, "fighter", 5, "standard", 1)
    const [player, foe] = combat.fighters
    expect(isWalkableCell(scene.walkable, player.cell.row, player.cell.col)).toBe(true)
    expect(combatPath(scene.walkable, player.cell, foe.cell).length).toBeGreaterThan(1)
    const rng = { next: () => 0.5 }
    expect(() => victoryReward(combat, scene, 5, rng)).toThrow("INVALID_VICTORY")
    foe.hp = 0
    const reward = victoryReward({ ...combat, status: "victory" }, scene, 5, rng)
    expect(reward.items.length).toBeGreaterThan(0)
    if (combat.bossDef) expect(reward.items.map((i) => i.id)).toEqual(combat.bossDef.dropItemIds)
    expect(reward.xp).toBeGreaterThan(0)
    expect(reward.gold).toBeGreaterThan(0)
  },
)

it("recognizes saved places and skips locations without an authored opponent", () => {
  expect(encounterLocation("Lantern Quay")).toBe("loc-harbor-docks")
  expect(encounterLocation("loc_harbor_docks")).toBe("loc-harbor-docks")
  expect(encounterLocation("The Briar Queen’s Court")).toBe("loc-briar-queens-court")
  expect(encounterLocation("Harbor Vaults")).toBe("loc-harbor-vaults")
  expect(encounterLocation("The Lantern & Lark")).toBeNull()
  expect(encounterLocation("loc-silvergale-memory-vault")).toBeNull()
  expect(() =>
    start(getExploreSceneByLocationId("loc-ironspire-undercroft")!, "fighter", 1, "standard", 1),
  ).toThrow("No opponents")
})

it("lets all twelve classes survive the starter encounter, with distinct difficulty bands", () => {
  const rates = (mode: DifficultyMode) => classes.map((cls) => winRate(docks, cls, 1, mode, 64))
  const standard = rates("standard")
  expect(Math.min(...standard)).toBeGreaterThan(0.4)
  const average = (values: number[]) => values.reduce((a, b) => a + b) / values.length
  expect(average(rates("story"))).toBeGreaterThan(average(standard) + 0.1)
  expect(average(rates("hard"))).toBeLessThan(average(standard) - 0.05)
})

it("gives low-armor casters a fighting chance against Korr without trivializing him", () => {
  for (const cls of ["wizard", "bard"]) {
    const standard = winRate(korr, cls, 9, "standard", 200)
    expect(standard).toBeGreaterThan(0.25)
    expect(standard).toBeLessThan(0.8)
    expect(winRate(korr, cls, 9, "hard", 200)).toBeLessThan(standard)
  }
})

it("will not issue rewards for a victory label while a foe still has HP", () => {
  const combat = start(docks, "fighter", 1, "standard", 23)
  combat.status = "victory"
  expect(() => victoryReward(combat, docks, 1, { next: () => 0 })).toThrow("INVALID_VICTORY")
})
