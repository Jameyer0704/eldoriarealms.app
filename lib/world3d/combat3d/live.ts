import type {
  CombatEncounter,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import { idleAnims, withDeaths } from "@/lib/world3d/combat3d/anim"
import { desiredCombatCamera } from "@/lib/world3d/combat3d/camera"
import { floatFromFeedback } from "@/lib/world3d/combat3d/floats"
import {
  COMBAT_MOVE_CELLS,
  COURTYARD_GRID,
  facingToward,
} from "@/lib/world3d/combat3d/grid"
import { nearestLivingEnemy } from "@/lib/world3d/combat3d/targeting"
import type { CombatSession, GridCell } from "@/lib/world3d/combat3d/types"
import { bannerFor } from "@/lib/world3d/combat3d/session"

const PLAYER_CELL: GridCell = { row: 9, col: 6 }
const ENEMY_CELLS: GridCell[] = [
  { row: 6, col: 6 },
  { row: 6, col: 9 },
  { row: 5, col: 4 },
  { row: 6, col: 11 },
]

function playerFighter(encounter: CombatEncounter) {
  return encounter.fighters.find((fighter) => fighter.team === "player")!
}

function placeCells(encounter: CombatEncounter): Record<string, GridCell> {
  const cells: Record<string, GridCell> = {}
  const hero = playerFighter(encounter)
  cells[hero.id] = PLAYER_CELL
  encounter.fighters
    .filter((fighter) => fighter.team === "enemy")
    .forEach((fighter, index) => {
      cells[fighter.id] = ENEMY_CELLS[index] ?? { row: 2, col: 4 + index * 2 }
    })
  return cells
}

function defaultFacing(cells: Record<string, GridCell>, encounter: CombatEncounter): Record<string, number> {
  const hero = playerFighter(encounter)
  const heroCell = cells[hero.id]!
  const facing: Record<string, number> = { [hero.id]: 0 }
  for (const fighter of encounter.fighters) {
    if (fighter.team !== "enemy") continue
    const cell = cells[fighter.id]
    if (cell) facing[fighter.id] = facingToward(cell, heroCell)
  }
  const nearest = nearestLivingEnemy(encounter.fighters, cells, heroCell)
  if (nearest && cells[nearest.id]) facing[hero.id] = facingToward(heroCell, cells[nearest.id]!)
  return facing
}

/** Build a view session from the server encounter. Outcomes stay on the server. */
export function sessionFromEncounter(input: {
  encounter: CombatEncounter
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  memory?: Record<string, unknown>
}): CombatSession {
  const cells = placeCells(input.encounter)
  const facing = defaultFacing(cells, input.encounter)
  const session: CombatSession = {
    memory: input.memory ?? {},
    player: input.player,
    inventory: input.inventory,
    spells: input.spells,
    encounter: input.encounter,
    grid: COURTYARD_GRID,
    cells,
    facing,
    moveLeft: COMBAT_MOVE_CELLS,
    selectedTargetId:
      nearestLivingEnemy(input.encounter.fighters, cells, cells[playerFighter(input.encounter).id]!)?.id ?? null,
    hoveredCell: null,
    hoveredTargetId: null,
    pendingSpellId: null,
    targeting: "attack",
    floats: [],
    banner: bannerFor(input.encounter),
    anims: idleAnims(input.encounter),
    camera: desiredCombatCamera({
      shot: "establish",
      grid: COURTYARD_GRID,
      cells,
      encounter: input.encounter,
    }),
    presenting: false,
    notice: input.encounter.lastFeedback?.text ?? "Combat started.",
    critFlash: Boolean(input.encounter.lastRoll?.critical),
    actedThisTurn: false,
  }
  return session
}

export function presentEncounterDelta(
  previous: CombatSession,
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
): CombatSession {
  const feedback = encounter.lastFeedback
  const hero = encounter.fighters.find((fighter) => fighter.team === "player")
  const target =
    encounter.fighters.find((fighter) => fighter.name === feedback?.targetName) ??
    encounter.fighters.find((fighter) => fighter.team === "enemy")
  const actor =
    feedback?.kind === "damage" && target?.team === "player"
      ? encounter.fighters.find((fighter) => fighter.team === "enemy" && fighter.hp > 0) ?? target
      : hero
  const anims = withDeaths(
    {
      ...idleAnims(encounter),
      ...(actor ? { [actor.id]: feedback?.kind === "heal" ? "cast" : "attack" } : {}),
      ...(target && feedback?.kind === "damage" ? { [target.id]: target.hp <= 0 ? "death" : "hit" } : {}),
      ...(hero && encounter.status === "victory" && hero.hp > 0 ? { [hero.id]: "victory" } : {}),
    },
    encounter,
  )
  const float = feedback ? floatFromFeedback(feedback, encounter, previous.grid, previous.cells, Boolean(encounter.lastRoll?.critical)) : null
  return {
    ...previous,
    encounter,
    player,
    inventory,
    anims,
    floats: float ? [...previous.floats, float] : previous.floats,
    banner: bannerFor(encounter),
    notice: feedback?.text ?? previous.notice,
    critFlash: Boolean(encounter.lastRoll?.critical),
    camera: desiredCombatCamera({
      shot:
        encounter.status === "victory"
          ? "victory"
          : encounter.status === "defeat"
            ? "defeat"
            : feedback?.kind === "damage"
              ? "impact"
              : "establish",
      grid: previous.grid,
      cells: previous.cells,
      encounter,
      actorId: actor?.id,
      targetId: target?.id,
    }),
    selectedTargetId:
      previous.selectedTargetId && encounter.fighters.some((fighter) => fighter.id === previous.selectedTargetId && fighter.hp > 0)
        ? previous.selectedTargetId
        : nearestLivingEnemy(encounter.fighters, previous.cells, previous.cells[hero?.id ?? ""] ?? PLAYER_CELL)?.id ?? null,
  }
}
