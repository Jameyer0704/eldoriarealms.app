import { playerAttackProfile } from "@/lib/game/combat/weapons"
import type { CombatFighter } from "@/lib/game/combat/types"
import {
  MELEE_REACH_CELLS,
  cellKey,
  cellToWorld,
  cellsInRadius,
  cellsInRange,
  combatPath,
  occupiedKeys,
  reachableCells,
} from "@/lib/world3d/combat3d/grid"
import {
  formatHitChance,
  inMeleeRange,
  inSpellRange,
  playerSpellAttackBonus,
  previewHitChance,
  spellProfile,
} from "@/lib/world3d/combat3d/targeting"
import type { CombatSceneState, CombatSession, GridCell } from "@/lib/world3d/combat3d/types"

function livingIds(session: CombatSession): Set<string> {
  return new Set(session.encounter.fighters.filter((fighter) => fighter.hp > 0).map((fighter) => fighter.id))
}

function heroOf(session: CombatSession): CombatFighter {
  return session.encounter.fighters.find((fighter) => fighter.team === "player")!
}

function hoverTarget(session: CombatSession): CombatFighter | undefined {
  const id = session.hoveredTargetId ?? session.selectedTargetId
  return session.encounter.fighters.find((fighter) => fighter.id === id && fighter.hp > 0 && fighter.team === "enemy")
}

export function buildCombatSceneState(session: CombatSession): CombatSceneState {
  const hero = heroOf(session)
  const heroCell = session.cells[hero.id] ?? { row: 0, col: 0 }
  const yourTurn =
    session.encounter.status === "active" &&
    session.encounter.fighters.find((fighter) => fighter.id === session.encounter.order[session.encounter.turnIndex])
      ?.team === "player" &&
    !session.presenting

  const occupied = occupiedKeys(session.cells, hero.id, livingIds(session))
  const reachable = yourTurn ? [...reachableCells(session.grid, heroCell, session.moveLeft, occupied)] : []
  const attackRange = yourTurn ? cellsInRange(session.grid, heroCell, MELEE_REACH_CELLS) : []

  const pendingSpell = session.pendingSpellId
    ? session.spells.find((spell) => spell.id === session.pendingSpellId)
    : undefined
  const spell = pendingSpell ?? (session.targeting === "spell" ? session.spells[0] : undefined)
  const profile = spell ? spellProfile(spell) : null
  const spellRange =
    yourTurn && profile && profile.targeting !== "self" ? cellsInRange(session.grid, heroCell, profile.rangeCells) : []

  const hoverCell = session.hoveredCell
  const aoeCells =
    yourTurn && profile && profile.aoeRadius > 0 && hoverCell
      ? cellsInRadius(session.grid, hoverCell, profile.aoeRadius)
      : []

  let pathPreview: GridCell[] = []
  if (yourTurn && hoverCell && reachable.includes(cellKey(hoverCell))) {
    pathPreview = combatPath(session.grid, heroCell, hoverCell, occupied, session.moveLeft)
  }

  const target = hoverTarget(session)
  const targetCell = target ? session.cells[target.id] : undefined
  let hitChance: number | null = null
  let inRange = false
  let label: string | null = null
  if (target && targetCell && yourTurn) {
    if (session.targeting === "spell" && profile) {
      inRange = profile.targeting === "self" || inSpellRange(heroCell, targetCell, profile.rangeCells)
      if (spell?.healing) {
        label = "Heal"
      } else if (spell && !spell.attack) {
        hitChance = 1
        label = inRange ? "Auto hit" : "Out of range"
      } else {
        hitChance = previewHitChance(playerSpellAttackBonus(session.player), target.ac)
        label = inRange ? `${formatHitChance(hitChance)} hit` : "Out of range"
      }
    } else {
      inRange = inMeleeRange(heroCell, targetCell)
      const bonus = playerAttackProfile(session.player, session.inventory).attackBonus
      hitChance = previewHitChance(bonus, target.ac)
      label = inRange ? `${formatHitChance(hitChance)} hit` : "Out of range"
    }
  }

  const activeId =
    session.encounter.status === "active" ? session.encounter.order[session.encounter.turnIndex] ?? null : null

  return {
    encounterId: session.encounter.id,
    status: session.encounter.status,
    round: session.encounter.round,
    activeFighterId: activeId,
    order: session.encounter.order,
    units: session.encounter.fighters.map((fighter) => {
      const cell = session.cells[fighter.id] ?? { row: 0, col: 0 }
      const highlight =
        fighter.id === session.hoveredTargetId
          ? "hover"
          : fighter.id === session.selectedTargetId
            ? "target"
            : fighter.id === activeId
              ? "active"
              : fighter.team === "player"
                ? "ally"
                : "none"
      return {
        id: fighter.id,
        name: fighter.name,
        team: fighter.team,
        kind: fighter.team,
        position: cellToWorld(session.grid, cell, 0),
        cell,
        facing: session.facing[fighter.id] ?? 0,
        hp: fighter.hp,
        maxHp: fighter.maxHp,
        ac: fighter.ac,
        anim:
          fighter.hp <= 0 || (session.encounter.status === "defeat" && fighter.team === "player")
            ? "death"
            : session.encounter.status === "victory" && fighter.team === "player" && !session.presenting
              ? "victory"
              : (session.anims[fighter.id] ?? "idle"),
        active: fighter.id === activeId,
        intent: fighter.intent,
        highlight,
      }
    }),
    grid: session.grid,
    reachable,
    pathPreview,
    attackRange,
    spellRange,
    aoeCells,
    hover: {
      targetId: target?.id ?? null,
      targetName: target?.name ?? null,
      hitChance,
      inRange,
      label,
    },
    selectedTargetId: session.selectedTargetId,
    targeting: session.targeting,
    pendingSpellId: session.pendingSpellId,
    camera: session.camera,
    floats: session.floats,
    banner: session.banner,
    outcome: session.encounter.status === "active" ? null : session.encounter.status,
    animByActorId: session.anims,
    moveLeft: session.moveLeft,
    critFlash: session.critFlash,
    lastFeedback: session.encounter.lastFeedback,
    encounter: session.encounter,
  }
}
