import { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
import { armorClassFromGear, syncPlayerArmorClass } from "@/lib/game/combat/armor"
import { resolveUntilPlayerTurn } from "@/lib/game/combat/engine"
import { withEnemyIntents } from "@/lib/game/combat/intent"
import { persistCombatEncounter, registerCombatEncounter } from "@/lib/game/combat/persist"
import { playerAttackProfile } from "@/lib/game/combat/weapons"
import { abilityModifier } from "@/lib/game/progression"
import type {
  CombatActionRequest,
  CombatEncounter,
  CombatFighter,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatRng,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import { idleAnims } from "@/lib/world3d/combat3d/anim"
import { desiredCombatCamera } from "@/lib/world3d/combat3d/camera"
import {
  COMBAT_MOVE_CELLS,
  COURTYARD_GRID,
  approachPath,
  cellKey,
  cellToWorld,
  combatPath,
  facingToward,
  occupiedKeys,
  reachableCells,
} from "@/lib/world3d/combat3d/grid"
import {
  inMeleeRange,
  inSpellRange,
  nearestLivingEnemy,
  spellProfile,
} from "@/lib/world3d/combat3d/targeting"
import type {
  CombatBeat,
  CombatSession,
  CombatStartEnemy,
  CombatTurnBanner,
  GridCell,
} from "@/lib/world3d/combat3d/types"

export const DEMO_PLAYER: CombatPlayerSnapshot = {
  id: "demo-hero",
  name: "Mira",
  characterClass: "wizard",
  level: 1,
  hp: 12,
  maxHp: 12,
  storedAc: 12,
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 16,
  wisdom: 10,
  charisma: 10,
  spellSlots: { "1": 2 },
  spellSlotsMax: { "1": 2 },
  gold: 4,
  xp: 0,
}

export const DEMO_BAG: CombatGearItem[] = [
  { id: "dagger", name: "Dagger", itemType: "weapon", equipped: true, quantity: 1 },
  {
    id: "potion",
    name: "Potion of Healing",
    itemType: "potion",
    equipped: false,
    quantity: 1,
    healExpr: "2d4+2",
  },
]

export const DEMO_SPELLS: CombatSpellOption[] = [
  { id: "fire_bolt", name: "Fire Bolt", level: 0, damage: "1d10", attack: true },
  { id: "magic_missile", name: "Magic Missile", level: 1, damage: "3d4+3", attack: false },
  { id: "cure_wounds", name: "Cure Wounds", level: 1, healing: "1d8", attack: false },
]

export const DEMO_THUGS: CombatStartEnemy[] = [
  {
    template: {
      id: "dock-thug-1",
      name: "Dock thug",
      enemyId: "dock-thug",
      ac: 12,
      maxHp: 10,
      dexMod: 1,
      attackBonus: 3,
      damageExpr: "1d6+1",
    },
    cell: { row: 3, col: 4 },
  },
  {
    template: {
      id: "dock-thug-2",
      name: "Wharf thug",
      enemyId: "dock-thug",
      ac: 12,
      maxHp: 10,
      dexMod: 1,
      attackBonus: 3,
      damageExpr: "1d6+1",
    },
    cell: { row: 3, col: 9 },
  },
]

export const DEMO_PLAYER_CELL: GridCell = { row: 9, col: 6 }

function livingIds(encounter: CombatEncounter): Set<string> {
  return new Set(encounter.fighters.filter((fighter) => fighter.hp > 0).map((fighter) => fighter.id))
}

function playerFighter(encounter: CombatEncounter): CombatFighter {
  return encounter.fighters.find((fighter) => fighter.team === "player")!
}

function activeFighter(encounter: CombatEncounter): CombatFighter | undefined {
  const id = encounter.order[encounter.turnIndex]
  return encounter.fighters.find((fighter) => fighter.id === id)
}

export function bannerFor(encounter: CombatEncounter): CombatTurnBanner {
  if (encounter.status === "victory") return { text: "Victory", tone: "victory" }
  if (encounter.status === "defeat") return { text: "Defeat", tone: "defeat" }
  if (encounter.status === "fled") return { text: "Escaped", tone: "fled" }
  const active = activeFighter(encounter)
  if (!active || active.team === "player") return { text: "Your turn", tone: "player" }
  return { text: `${active.name}'s turn`, tone: "enemy" }
}

function cameraFor(
  session: Pick<CombatSession, "grid" | "cells" | "encounter">,
  shot: CombatSession["camera"]["shot"],
  actorId?: string | null,
  targetId?: string | null,
) {
  return desiredCombatCamera({
    shot,
    grid: session.grid,
    cells: session.cells,
    encounter: session.encounter,
    actorId: actorId ?? session.encounter.order[session.encounter.turnIndex],
    targetId,
  })
}

function placeCells(
  encounter: CombatEncounter,
  enemies: CombatStartEnemy[],
  playerCell: GridCell,
): Record<string, GridCell> {
  const cells: Record<string, GridCell> = {}
  const hero = playerFighter(encounter)
  cells[hero.id] = playerCell
  const foes = encounter.fighters.filter((fighter) => fighter.team === "enemy")
  foes.forEach((fighter, index) => {
    cells[fighter.id] = enemies[index]?.cell ?? { row: 2, col: 4 + index * 3 }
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

function makeSession(input: {
  memory: Record<string, unknown>
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  encounter: CombatEncounter
  cells: Record<string, GridCell>
  facing: Record<string, number>
}): CombatSession {
  const session: CombatSession = {
    memory: input.memory,
    player: input.player,
    inventory: input.inventory,
    spells: input.spells,
    encounter: input.encounter,
    grid: COURTYARD_GRID,
    cells: input.cells,
    facing: input.facing,
    moveLeft: COMBAT_MOVE_CELLS,
    selectedTargetId:
      nearestLivingEnemy(input.encounter.fighters, input.cells, input.cells[playerFighter(input.encounter).id]!)?.id ??
      null,
    hoveredCell: null,
    hoveredTargetId: null,
    pendingSpellId: null,
    targeting: "move",
    floats: [],
    banner: bannerFor(input.encounter),
    anims: idleAnims(input.encounter),
    camera: desiredCombatCamera({
      shot: "establish",
      grid: COURTYARD_GRID,
      cells: input.cells,
      encounter: input.encounter,
    }),
    presenting: false,
    notice: input.encounter.lastFeedback?.text ?? "Combat started.",
    critFlash: false,
    actedThisTurn: false,
  }
  session.camera = cameraFor(session, input.encounter.status === "active" ? "active-unit" : "establish")
  return session
}

/**
 * WS-7 start is 1v1. Two dock thugs are assembled with the same helpers the
 * engine uses, then registered. Every later hit, HP change, slot spend, and
 * loot drop goes through `applyAuthoritativeCombat`.
 */
function assembleEncounter(input: {
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  enemies: CombatStartEnemy[]
  ownerPlayerId: string
  seed: string
  rng: CombatRng
}): {
  encounter: CombatEncounter
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  beforeOpen: CombatEncounter
} {
  const synced = syncPlayerArmorClass(input.player, input.inventory)
  const dexMod = abilityModifier(synced.dexterity)
  const profile = playerAttackProfile(synced, input.inventory)
  const hero: CombatFighter = {
    id: synced.id,
    name: synced.name,
    team: "player",
    hp: synced.hp,
    maxHp: synced.maxHp,
    ac: synced.storedAc,
    initiative: input.rng.d20() + dexMod,
    dexMod,
    attackBonus: profile.attackBonus,
    damageExpr: profile.damageExpr,
  }
  const foes: CombatFighter[] = input.enemies.map((entry) => ({
    id: entry.template.id,
    name: entry.template.name,
    team: "enemy" as const,
    enemyId: entry.template.enemyId ?? entry.template.id,
    portraitSrc: entry.template.portraitSrc,
    hp: entry.template.maxHp,
    maxHp: entry.template.maxHp,
    ac: entry.template.ac,
    initiative: input.rng.d20() + entry.template.dexMod,
    dexMod: entry.template.dexMod,
    attackBonus: entry.template.attackBonus,
    damageExpr: entry.template.damageExpr,
  }))
  const fighters = [hero, ...foes]
  const order = [...fighters]
    .sort((a, b) => b.initiative - a.initiative || (a.team === "player" ? -1 : 1))
    .map((fighter) => fighter.id)
  const beforeOpen: CombatEncounter = {
    id: `enc-${input.seed}`,
    registered: true,
    ownerPlayerId: input.ownerPlayerId,
    revision: 1,
    seed: input.seed,
    status: "active",
    round: 1,
    turnIndex: 0,
    order,
    fighters: withEnemyIntents(fighters, 1),
    playerDefending: false,
    lastRoll: null,
    lastFeedback: {
      kind: "info",
      targetName: foes[0]?.name ?? "Enemy",
      text: `${synced.name} ${hero.initiative} · ${foes.map((foe) => `${foe.name} ${foe.initiative}`).join(" · ")}`,
    },
    loot: [],
    gold: 0,
    xp: 0,
  }
  let encounter = beforeOpen
  let player = synced
  let inventory = input.inventory
  const first = encounter.fighters.find((fighter) => fighter.id === encounter.order[0])
  if (first?.team === "enemy") {
    const opened = resolveUntilPlayerTurn(encounter, player, inventory, input.rng)
    encounter = opened.encounter
    player = opened.player
    inventory = opened.inventory
  }
  return { encounter, player, inventory, beforeOpen }
}

export function startSceneCombat(input: {
  player?: CombatPlayerSnapshot
  inventory?: CombatGearItem[]
  spells?: CombatSpellOption[]
  enemies?: CombatStartEnemy[]
  ownerPlayerId?: string
  seed: string
  rng: CombatRng
  playerCell?: GridCell
}): { session: CombatSession; beats: CombatBeat[] } {
  const player = input.player ?? DEMO_PLAYER
  const inventory = input.inventory ?? DEMO_BAG
  const spells = input.spells ?? DEMO_SPELLS
  const enemies = input.enemies ?? DEMO_THUGS
  const ownerPlayerId = input.ownerPlayerId ?? player.id
  const playerCell = input.playerCell ?? DEMO_PLAYER_CELL

  let memory: Record<string, unknown> = {}
  let encounter: CombatEncounter
  let nextPlayer = player
  let nextInventory = inventory
  let beforeOpen: CombatEncounter | null = null

  if (enemies.length === 1) {
    const started = applyAuthoritativeCombat({
      memory: {},
      player,
      inventory,
      spells,
      command: {
        type: "start",
        enemy: enemies[0]!.template,
        ownerPlayerId,
        seed: input.seed,
      },
      rng: input.rng,
    })
    memory = started.memory
    encounter = started.encounter
    nextPlayer = started.player
    nextInventory = started.inventory
  } else {
    const assembled = assembleEncounter({
      player,
      inventory,
      enemies,
      ownerPlayerId,
      seed: input.seed,
      rng: input.rng,
    })
    encounter = assembled.encounter
    nextPlayer = assembled.player
    nextInventory = assembled.inventory
    beforeOpen = assembled.beforeOpen
    memory = registerCombatEncounter({}, encounter)
  }

  const cells = placeCells(encounter, enemies, playerCell)
  const facing = defaultFacing(cells, encounter)
  const session = makeSession({
    memory,
    player: nextPlayer,
    inventory: nextInventory,
    spells,
    encounter,
    cells,
    facing,
  })

  const openEncounter = beforeOpen ?? encounter
  const openedOnEnemy =
    (beforeOpen
      ? beforeOpen.fighters.find((fighter) => fighter.id === beforeOpen.order[0])?.team === "enemy"
      : nextPlayer.hp < player.hp || /hits for|misses/.test(encounter.lastFeedback?.text ?? "")) === true
  const phase = openedOnEnemy
    ? planEnemyPhase(session, openEncounter, encounter, cells, facing)
    : { beats: [] as CombatBeat[], cells, facing }

  session.cells = phase.cells
  session.facing = phase.facing
  session.camera = cameraFor(session, "active-unit")

  const beats: CombatBeat[] = [
    {
      kind: "banner",
      banner: { text: "Roll initiative", tone: "player" },
      camera: cameraFor({ ...session, cells }, "establish"),
    },
    ...phase.beats,
    {
      kind: "banner",
      banner: bannerFor(encounter),
      camera: cameraFor(session, encounter.status === "victory" ? "victory" : encounter.status === "defeat" ? "defeat" : "active-unit"),
      encounter,
      player: nextPlayer,
      inventory: nextInventory,
      anims: idleAnims(encounter),
    },
  ]
  if (encounter.status === "victory" || encounter.status === "defeat") {
    beats.push(outcomeBeat(session))
  }
  return { session, beats }
}

export function hoverScene(session: CombatSession, cell: GridCell | null, targetId: string | null): CombatSession {
  return { ...session, hoveredCell: cell, hoveredTargetId: targetId }
}

export function selectSceneTarget(session: CombatSession, targetId: string | null): CombatSession {
  return { ...session, selectedTargetId: targetId }
}

export function setSceneTargeting(
  session: CombatSession,
  targeting: CombatSession["targeting"],
  pendingSpellId: string | null = session.pendingSpellId,
): CombatSession {
  return { ...session, targeting, pendingSpellId }
}

export function movePlayer(session: CombatSession, dest: GridCell): CombatSession {
  if (session.presenting || session.encounter.status !== "active") return session
  const actor = activeFighter(session.encounter)
  if (!actor || actor.team !== "player") {
    return { ...session, notice: "Wait for your turn." }
  }
  const hero = playerFighter(session.encounter)
  const from = session.cells[hero.id]
  if (!from) return session
  const occupied = occupiedKeys(session.cells, hero.id, livingIds(session.encounter))
  const reach = reachableCells(session.grid, from, session.moveLeft, occupied)
  if (!reach.has(cellKey(dest))) {
    return { ...session, notice: "That square is out of reach." }
  }
  const path = combatPath(session.grid, from, dest, occupied, session.moveLeft)
  if (path.length < 2) return session
  const steps = path.length - 1
  const cells = { ...session.cells, [hero.id]: dest }
  const facing = { ...session.facing, [hero.id]: facingToward(from, dest) }
  return {
    ...session,
    cells,
    facing,
    moveLeft: Math.max(0, session.moveLeft - steps),
    anims: { ...session.anims, [hero.id]: "walk" },
    camera: desiredCombatCamera({
      shot: "move",
      grid: session.grid,
      cells,
      encounter: session.encounter,
      actorId: hero.id,
    }),
    notice: `Moved ${steps * 5} ft.`,
    targeting: session.targeting === "spell" ? "spell" : "move",
  }
}

/** Spend remaining movement to close with a target. Does not resolve a hit. */
export function closeForMelee(session: CombatSession, targetId: string): CombatSession {
  if (session.presenting || session.encounter.status !== "active") return session
  const actor = activeFighter(session.encounter)
  if (!actor || actor.team !== "player") {
    return { ...session, notice: "Wait for your turn." }
  }
  const hero = playerFighter(session.encounter)
  const from = session.cells[hero.id]
  const target = session.encounter.fighters.find((fighter) => fighter.id === targetId && fighter.hp > 0)
  const goal = target ? session.cells[target.id] : undefined
  if (!from || !target || !goal) {
    return { ...session, notice: "Select a living target." }
  }
  if (inMeleeRange(from, goal)) {
    return { ...session, selectedTargetId: targetId, targeting: "attack" }
  }
  const occupied = occupiedKeys(session.cells, hero.id, livingIds(session.encounter))
  const path = approachPath(session.grid, from, goal, occupied, session.moveLeft)
  if (path.length < 2) {
    return {
      ...session,
      selectedTargetId: targetId,
      targeting: "attack",
      notice: "Cannot close with that target this turn.",
    }
  }
  const dest = path[path.length - 1]!
  const steps = path.length - 1
  const cells = { ...session.cells, [hero.id]: dest }
  const reached = inMeleeRange(dest, goal)
  return {
    ...session,
    cells,
    facing: { ...session.facing, [hero.id]: facingToward(dest, goal) },
    moveLeft: Math.max(0, session.moveLeft - steps),
    selectedTargetId: targetId,
    targeting: "attack",
    anims: { ...session.anims, [hero.id]: "walk" },
    camera: desiredCombatCamera({
      shot: "move",
      grid: session.grid,
      cells,
      encounter: session.encounter,
      actorId: hero.id,
      targetId,
    }),
    notice: reached ? `Closed ${steps * 5} ft to strike.` : `Advanced ${steps * 5} ft. Still out of reach.`,
  }
}

function refuse(session: CombatSession, reason: string): { session: CombatSession; beats: CombatBeat[] } {
  return { session: { ...session, notice: reason }, beats: [] }
}

function bindTarget(session: CombatSession, action: CombatActionRequest): CombatActionRequest {
  if (action.kind !== "attack" && action.kind !== "spell") return action
  const spell = action.kind === "spell" ? session.spells.find((entry) => entry.id === action.spellId) : undefined
  if (spell && spellProfile(spell).targeting === "self") return action
  const heroCell = session.cells[playerFighter(session.encounter).id]!
  const chosen =
    session.selectedTargetId ??
    session.hoveredTargetId ??
    action.targetId ??
    nearestLivingEnemy(session.encounter.fighters, session.cells, heroCell)?.id
  return { ...action, targetId: chosen }
}

function spatialGate(session: CombatSession, action: CombatActionRequest): string | null {
  const hero = playerFighter(session.encounter)
  const from = session.cells[hero.id]
  if (!from) return "Missing player cell."
  if (action.kind === "attack") {
    const target = session.encounter.fighters.find((fighter) => fighter.id === action.targetId && fighter.hp > 0)
    if (!target) return "Select a living target."
    const to = session.cells[target.id]
    if (!to || !inMeleeRange(from, to)) return "Move closer to strike."
  }
  if (action.kind === "spell") {
    const spell = session.spells.find((entry) => entry.id === action.spellId)
    if (!spell) return "You do not know that spell."
    const profile = spellProfile(spell)
    if (profile.targeting === "self") return null
    const target = session.encounter.fighters.find((fighter) => fighter.id === action.targetId && fighter.hp > 0)
    if (!target) return "Select a living target."
    const to = session.cells[target.id]
    if (!to || !inSpellRange(from, to, profile.rangeCells)) return "That target is out of spell range."
  }
  return null
}

export function actSceneCombat(
  session: CombatSession,
  action: CombatActionRequest,
  rng: CombatRng,
): { session: CombatSession; beats: CombatBeat[] } {
  if (session.presenting) return refuse(session, "Wait for the action to finish.")
  if (session.encounter.status !== "active") return refuse(session, "Combat is over.")
  const actor = activeFighter(session.encounter)
  if (!actor || actor.team !== "player") return refuse(session, "Wait for your turn.")

  const bound = bindTarget(session, action)
  const blocked = spatialGate(session, bound)
  if (blocked) return refuse(session, blocked)

  const before = session.encounter
  const result = applyAuthoritativeCombat({
    memory: session.memory,
    player: session.player,
    inventory: session.inventory,
    spells: session.spells,
    command: { type: "act", action: bound },
    rng,
  })
  if (result.refused) return refuse(session, result.refused)

  const memory =
    result.encounter.status === "active" ? result.memory : { ...result.memory, combat: result.encounter }

  const phase = planEnemyPhase(session, before, result.encounter, session.cells, session.facing)
  const nextSession: CombatSession = {
    ...session,
    memory,
    player: result.player,
    inventory: result.inventory,
    encounter: result.encounter,
    cells: phase.cells,
    facing: phase.facing,
    selectedTargetId:
      result.encounter.fighters.find((fighter) => fighter.id === session.selectedTargetId && fighter.hp > 0)?.id ??
      nearestLivingEnemy(
        result.encounter.fighters,
        phase.cells,
        phase.cells[playerFighter(result.encounter).id]!,
      )?.id ??
      null,
    pendingSpellId: null,
    targeting: "move",
    actedThisTurn: true,
    moveLeft: COMBAT_MOVE_CELLS,
    notice: result.encounter.lastFeedback?.text ?? session.notice,
    banner: bannerFor(result.encounter),
    anims: idleAnims(result.encounter),
  }

  const beats = [
    ...playerActionBeats(session, nextSession, bound, before, result.encounter),
    ...phase.beats,
    outcomeBeat(nextSession),
  ]
  return { session: nextSession, beats }
}

export function endSceneTurn(session: CombatSession, rng: CombatRng): { session: CombatSession; beats: CombatBeat[] } {
  if (session.presenting) return refuse(session, "Wait for the action to finish.")
  if (session.encounter.status !== "active") return refuse(session, "Combat is over.")
  const actor = activeFighter(session.encounter)
  if (!actor || actor.team !== "player") return refuse(session, "Wait for your turn.")

  const advanced = advancePastPlayer(session.encounter)
  const settled = resolveUntilPlayerTurn(advanced, session.player, session.inventory, rng)
  const memory = persistCombatEncounter(session.memory, settled.encounter)
  const phase = planEnemyPhase(session, session.encounter, settled.encounter, session.cells, session.facing)
  const nextSession: CombatSession = {
    ...session,
    memory: settled.encounter.status === "active" ? memory : { ...memory, combat: settled.encounter },
    player: settled.player,
    inventory: settled.inventory,
    encounter: settled.encounter,
    cells: phase.cells,
    facing: phase.facing,
    moveLeft: COMBAT_MOVE_CELLS,
    actedThisTurn: false,
    targeting: "move",
    pendingSpellId: null,
    notice: settled.encounter.lastFeedback?.text ?? "Turn ended.",
    banner: bannerFor(settled.encounter),
    anims: idleAnims(settled.encounter),
  }
  nextSession.camera = cameraFor(
    nextSession,
    settled.encounter.status === "victory" ? "victory" : settled.encounter.status === "defeat" ? "defeat" : "active-unit",
  )
  const beats: CombatBeat[] = [
    { kind: "banner", banner: { text: "Turn ended", tone: "player" } },
    ...phase.beats,
    outcomeBeat(nextSession),
  ]
  return { session: nextSession, beats }
}

function advancePastPlayer(encounter: CombatEncounter): CombatEncounter {
  let turnIndex = encounter.turnIndex
  let round = encounter.round
  for (let i = 0; i < encounter.order.length; i++) {
    turnIndex += 1
    if (turnIndex >= encounter.order.length) {
      turnIndex = 0
      round += 1
    }
    const next = encounter.fighters.find((fighter) => fighter.id === encounter.order[turnIndex])
    if (next && next.hp > 0) {
      return {
        ...encounter,
        turnIndex,
        round,
        playerDefending: next.team === "player" ? false : encounter.playerDefending,
        fighters: withEnemyIntents(encounter.fighters, round),
      }
    }
  }
  return encounter
}

function playerActionBeats(
  beforeSession: CombatSession,
  after: CombatSession,
  action: CombatActionRequest,
  before: CombatEncounter,
  resolved: CombatEncounter,
): CombatBeat[] {
  const hero = playerFighter(resolved)
  const beats: CombatBeat[] = []
  const targetId = action.kind === "attack" || action.kind === "spell" ? action.targetId : hero.id
  const view = { ...after, cells: beforeSession.cells, facing: beforeSession.facing }

  if (action.kind === "defend") {
    beats.push({
      kind: "block",
      actorId: hero.id,
      anims: { [hero.id]: "block" },
      camera: cameraFor(view, "active-unit", hero.id),
      banner: { text: "You raise your guard", tone: "player" },
    })
    return beats
  }

  if (action.kind === "flee") {
    beats.push({
      kind: resolved.status === "fled" ? "fled" : "miss",
      actorId: hero.id,
      banner: {
        text: resolved.status === "fled" ? "Escaped" : "You fail to break away",
        tone: resolved.status === "fled" ? "fled" : "player",
      },
      camera: cameraFor(view, "active-unit", hero.id),
    })
    return beats
  }

  const beforeHero = playerFighter(before)
  const afterHero = playerFighter(resolved)
  if (action.kind === "item" || (action.kind === "spell" && after.spells.find((spell) => spell.id === action.spellId)?.healing)) {
    const amount = Math.max(0, afterHero.hp - beforeHero.hp)
    beats.push({
      kind: "heal",
      actorId: hero.id,
      targetId: hero.id,
      anims: { [hero.id]: action.kind === "spell" ? "cast" : "idle" },
      camera: cameraFor(view, "cast", hero.id, hero.id),
      float: { kind: "heal", text: `+${amount}`, amount, targetId: hero.id },
    })
    return beats
  }

  const cast = action.kind === "spell"
  beats.push({
    kind: cast ? "cast" : "attack",
    actorId: hero.id,
    targetId,
    anims: { [hero.id]: cast ? "cast" : "attack" },
    camera: cameraFor(view, cast ? "cast" : "attack", hero.id, targetId),
  })

  const beforeTarget = before.fighters.find((fighter) => fighter.id === targetId)
  const afterTarget = resolved.fighters.find((fighter) => fighter.id === targetId)
  if (beforeTarget && afterTarget && targetId) {
    if (afterTarget.hp < beforeTarget.hp) {
      const amount = beforeTarget.hp - afterTarget.hp
      const crit = Boolean(resolved.lastRoll?.critical && resolved.lastRoll.hit)
      beats.push({
        kind: "hit",
        actorId: hero.id,
        targetId,
        crit,
        anims: { [targetId]: afterTarget.hp <= 0 ? "death" : "hit" },
        camera: cameraFor(view, "impact", hero.id, targetId),
        float: {
          kind: crit ? "crit" : "damage",
          text: crit ? `${amount}!` : `${amount}`,
          amount,
          targetId,
        },
      })
      if (afterTarget.hp <= 0) beats.push({ kind: "death", actorId: targetId, anims: { [targetId]: "death" } })
    } else {
      beats.push({
        kind: "miss",
        actorId: hero.id,
        targetId,
        camera: cameraFor(view, "impact", hero.id, targetId),
        float: { kind: "miss", text: "Miss", targetId },
      })
    }
  }
  return beats
}

function enemiesWhoActed(before: CombatEncounter, after: CombatEncounter): CombatFighter[] {
  if (after.status === "fled" || after.status === "victory") return []
  const order = before.order
  if (!order.length) return []

  const beforeActor = before.fighters.find((fighter) => fighter.id === order[before.turnIndex])
  const startOnEnemy = beforeActor?.team === "enemy"
  const acted: CombatFighter[] = []
  let index = before.turnIndex

  for (let step = 0; step < order.length; step++) {
    if (!(startOnEnemy && step === 0)) index = (index + 1) % order.length
    const id = order[index]
    const prior = before.fighters.find((fighter) => fighter.id === id)
    const living = after.fighters.find((fighter) => fighter.id === id)
    if (!prior) continue
    if (prior.team === "player") break
    if (prior.hp > 0 && (living?.hp ?? 0) > 0) acted.push(living ?? prior)
    if (after.status === "defeat") break
  }

  if (!acted.length) {
    const beforeHp = playerFighter(before).hp
    const afterHp = after.status === "defeat" ? 0 : playerFighter(after).hp
    const text = after.lastFeedback?.text ?? ""
    if (afterHp < beforeHp || /hits for|misses/.test(text)) {
      return before.fighters.filter((fighter) => fighter.team === "enemy" && fighter.hp > 0)
    }
  }
  return uniqueFighters(acted)
}

function uniqueFighters(fighters: CombatFighter[]): CombatFighter[] {
  const seen = new Set<string>()
  return fighters.filter((fighter) => {
    if (seen.has(fighter.id)) return false
    seen.add(fighter.id)
    return true
  })
}

function parseEnemyLine(text: string, name: string): { kind: "hit" | "miss"; amount?: number } | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const hit = new RegExp(`${escaped} hits for (\\d+) damage`).exec(text)
  if (hit) return { kind: "hit", amount: Number(hit[1]) }
  const miss = new RegExp(`${escaped} misses`).exec(text)
  if (miss) return { kind: "miss" }
  return null
}

function planEnemyPhase(
  session: CombatSession,
  before: CombatEncounter,
  after: CombatEncounter,
  cells: Record<string, GridCell>,
  facing: Record<string, number>,
): { beats: CombatBeat[]; cells: Record<string, GridCell>; facing: Record<string, number> } {
  const acted = enemiesWhoActed(before, after)
  if (!acted.length) return { beats: [], cells, facing }

  const hero = playerFighter(after)
  const beats: CombatBeat[] = []
  let nextCells = { ...cells }
  let nextFacing = { ...facing }
  const feedback = after.lastFeedback?.text ?? ""
  let cursorHp = playerFighter(before).hp
  if (playerFighter(after).hp > cursorHp) cursorHp = playerFighter(after).hp
  const finalHp = after.status === "defeat" ? 0 : playerFighter(after).hp

  for (const enemy of acted) {
    const intent = before.fighters.find((fighter) => fighter.id === enemy.id)?.intent ?? enemy.intent
    beats.push({
      kind: "intent",
      actorId: enemy.id,
      banner: { text: `${enemy.name}: ${intent?.label ?? "Closing in"}`, tone: "enemy" },
      camera: desiredCombatCamera({
        shot: "enemy-intent",
        grid: session.grid,
        cells: nextCells,
        encounter: after,
        actorId: enemy.id,
        targetId: hero.id,
      }),
    })

    const from = nextCells[enemy.id]
    const goal = nextCells[hero.id]
    if (from && goal && (after.fighters.find((fighter) => fighter.id === enemy.id)?.hp ?? 0) > 0) {
      const occupied = occupiedKeys(nextCells, enemy.id, livingIds(after))
      const path = approachPath(session.grid, from, goal, occupied, COMBAT_MOVE_CELLS)
      const dest = path[path.length - 1] ?? from
      nextFacing = { ...nextFacing, [enemy.id]: facingToward(dest, goal) }
      if (path.length > 1) {
        nextCells = { ...nextCells, [enemy.id]: dest }
        beats.push({
          kind: "move",
          actorId: enemy.id,
          path,
          cells: { ...nextCells },
          facing: { ...nextFacing },
          anims: { [enemy.id]: "walk" },
          camera: desiredCombatCamera({
            shot: "move",
            grid: session.grid,
            cells: nextCells,
            encounter: after,
            actorId: enemy.id,
          }),
        })
      }
    }

    beats.push({
      kind: "attack",
      actorId: enemy.id,
      targetId: hero.id,
      anims: { [enemy.id]: "attack" },
      camera: desiredCombatCamera({
        shot: "attack",
        grid: session.grid,
        cells: nextCells,
        encounter: after,
        actorId: enemy.id,
        targetId: hero.id,
      }),
    })

    const parsed = parseEnemyLine(feedback, enemy.name)
    const lastActor = enemy.id === acted[acted.length - 1]?.id
    const leftover = Math.max(0, cursorHp - finalHp)
    if (parsed?.kind === "miss" || (!parsed && leftover <= 0)) {
      beats.push({
        kind: "miss",
        actorId: enemy.id,
        targetId: hero.id,
        float: { kind: "miss", text: "Miss", targetId: hero.id },
        camera: desiredCombatCamera({
          shot: "impact",
          grid: session.grid,
          cells: nextCells,
          encounter: after,
          actorId: enemy.id,
          targetId: hero.id,
        }),
      })
    } else {
      const amount = parsed?.amount ?? (lastActor ? leftover : 0)
      if (amount <= 0) {
        beats.push({
          kind: "miss",
          actorId: enemy.id,
          targetId: hero.id,
          float: { kind: "miss", text: "Miss", targetId: hero.id },
        })
      } else {
        cursorHp = Math.max(0, cursorHp - amount)
        beats.push({
          kind: "hit",
          actorId: enemy.id,
          targetId: hero.id,
          anims: { [hero.id]: cursorHp <= 0 ? "death" : "hit" },
          float: { kind: "damage", text: `${amount}`, amount, targetId: hero.id },
          camera: desiredCombatCamera({
            shot: "impact",
            grid: session.grid,
            cells: nextCells,
            encounter: after,
            actorId: enemy.id,
            targetId: hero.id,
          }),
        })
      }
    }
  }

  return { beats, cells: nextCells, facing: nextFacing }
}

function outcomeBeat(session: CombatSession): CombatBeat {
  const hero = playerFighter(session.encounter)
  if (session.encounter.status === "victory") {
    return {
      kind: "victory",
      actorId: hero.id,
      banner: { text: "Victory", tone: "victory" },
      anims: { [hero.id]: "victory" },
      camera: cameraFor(session, "victory", hero.id),
      encounter: session.encounter,
      player: session.player,
      inventory: session.inventory,
    }
  }
  if (session.encounter.status === "defeat") {
    return {
      kind: "defeat",
      actorId: hero.id,
      banner: { text: "Defeat", tone: "defeat" },
      anims: { [hero.id]: "hit" },
      camera: cameraFor(session, "defeat", hero.id),
      encounter: session.encounter,
      player: session.player,
      inventory: session.inventory,
    }
  }
  if (session.encounter.status === "fled") {
    return {
      kind: "fled",
      banner: { text: "Escaped", tone: "fled" },
      camera: cameraFor(session, "establish"),
    }
  }
  return {
    kind: "banner",
    banner: bannerFor(session.encounter),
    camera: cameraFor(session, "active-unit"),
    encounter: session.encounter,
    player: session.player,
    inventory: session.inventory,
    anims: idleAnims(session.encounter),
  }
}

export function applyBeatToSession(session: CombatSession, beat: CombatBeat): CombatSession {
  const next: CombatSession = {
    ...session,
    anims: beat.anims ? { ...session.anims, ...beat.anims } : session.anims,
    camera: beat.camera ?? session.camera,
    banner: beat.banner ?? session.banner,
    cells: beat.cells ?? session.cells,
    facing: beat.facing ?? session.facing,
    encounter: beat.encounter ?? session.encounter,
    player: beat.player ?? session.player,
    inventory: beat.inventory ?? session.inventory,
    critFlash: Boolean(beat.crit),
  }
  if (beat.float) {
    const cell = next.cells[beat.float.targetId]
    if (cell) {
      next.floats = [
        ...session.floats,
        {
          id: `${beat.float.targetId}-${beat.kind}-${session.floats.length}-${Date.now()}`,
          kind: beat.float.kind,
          text: beat.float.text,
          amount: beat.float.amount,
          targetId: beat.float.targetId,
          position: cellToWorld(session.grid, cell, 3.45),
          bornAt: Date.now(),
        },
      ]
    }
    if (beat.kind === "hit" && beat.float.amount != null) {
      next.encounter = {
        ...next.encounter,
        fighters: next.encounter.fighters.map((fighter) =>
          fighter.id === beat.float!.targetId
            ? { ...fighter, hp: Math.max(0, fighter.hp - beat.float!.amount!) }
            : fighter,
        ),
      }
      const hero = next.encounter.fighters.find((fighter) => fighter.team === "player")
      if (hero) next.player = { ...next.player, hp: hero.hp }
    }
    if (beat.kind === "heal" && beat.float.amount != null) {
      next.encounter = {
        ...next.encounter,
        fighters: next.encounter.fighters.map((fighter) =>
          fighter.id === beat.float!.targetId
            ? { ...fighter, hp: Math.min(fighter.maxHp, fighter.hp + beat.float!.amount!) }
            : fighter,
        ),
      }
      const hero = next.encounter.fighters.find((fighter) => fighter.team === "player")
      if (hero) next.player = { ...next.player, hp: hero.hp }
    }
  }
  if (beat.kind === "banner" && beat.banner?.tone === "player" && beat.banner.text === "Your turn") {
    next.moveLeft = COMBAT_MOVE_CELLS
    next.actedThisTurn = false
    next.anims = idleAnims(next.encounter)
  }
  return next
}

export function sceneAc(session: CombatSession): number {
  return armorClassFromGear(session.player, session.inventory)
}
