"use client"

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { CommandForm } from "@/components/game/command-form"
import {
  commandText,
  stanceForCommand,
  type CommandHandler,
  type CommandResult,
} from "@/lib/game/action-commands"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import { activeFighter, playerFighter } from "@/lib/game/explore/combat-initiative"
import {
  chebyshevDistance,
  parseCellId,
  reachableCombatCells,
} from "@/lib/game/explore/combat-grid"
import { previewHitChanceForTarget } from "@/lib/game/explore/combat-resolve"
import {
  COMBAT_DASH_CHOICE,
  COMBAT_END_TURN_CHOICE,
  type ExploreCombatPhase,
} from "@/lib/game/explore/combat-types"
import type { GridCell } from "@/lib/game/explore/path"
import type { PlayerAction } from "@/lib/game/explore/schema"
import { COMBAT_ACTIONS, CombatActionDock, type CombatDockAction } from "./combat-action-dock"
import { CombatHitChanceCard } from "./combat-hit-chance-card"
import { CombatInitiativeStrip } from "./combat-initiative-strip"
import { ExploreBossArena } from "./explore-boss-arena"
import styles from "./combat.module.css"

export interface ExploreCombatOverlayProps {
  combat: ExploreCombatPhase
  walkable: string[]
  disabled?: boolean
  commandRef?: Ref<CommandHandler>
  banner?: string
  hitChanceLine?: string
  rollResult?: { d20: number; total: number; success: boolean }
  gearDiceBonus?: number
  selectedTargetId?: string
  onPlayerAction: (action: PlayerAction) => void
  sessionId: string
  clientTurn: number
}

function cellName(cell: GridCell) {
  return `${cell.row + 1},${cell.col + 1}`
}

function destinations(combat: ExploreCombatPhase, walkable: string[], target?: GridCell) {
  const player = playerFighter(combat)
  if (!player || !target || !combat.movementRemaining) return []
  const occupied = new Set(
    combat.fighters
      .filter((f) => f.team === "enemy" && f.hp > 0)
      .map((f) => `${f.cell.row},${f.cell.col}`),
  )
  const walk = reachableCombatCells(walkable, player.cell, combat.movementRemaining, occupied)
  const reach = combat.actionRemaining
    ? reachableCombatCells(walkable, player.cell, combat.movementRemaining * 2, occupied)
    : walk
  reach.delete(`${player.cell.row},${player.cell.col}`)
  return Array.from(reach, (id) => {
    const cell = parseCellId(id)!
    return {
      id,
      label: cellName(cell),
      dashOnly: !walk.has(id),
      distance: chebyshevDistance(cell, target),
    }
  }).sort((a, b) => a.distance - b.distance)
}

export function ExploreCombatOverlay({
  combat,
  walkable,
  commandRef,
  disabled,
  banner,
  hitChanceLine,
  rollResult,
  gearDiceBonus = 0,
  selectedTargetId,
  onPlayerAction,
  sessionId,
  clientTurn,
}: ExploreCombatOverlayProps) {
  const reducedMotion = useReducedMotion()
  const actor = activeFighter(combat)
  const player = playerFighter(combat)
  const enemies = combat.fighters.filter((f) => f.team === "enemy" && f.hp > 0)
  const targetLabel = (enemy: (typeof enemies)[number]) => enemy.name + " · " + cellName(enemy.cell)
  const boss = enemies.find((f) => f.bossId)
  const [targetId, setTargetId] = useState(selectedTargetId)
  const [destination, setDestination] = useState("")
  const target = enemies.find((f) => f.id === targetId) ?? enemies[0]
  const moves = useMemo(
    () => destinations(combat, walkable, target?.cell),
    [combat, walkable, target],
  )
  const chosen = moves.find((cell) => cell.label === destination)
  const canAct =
    !disabled && actor?.team === "player" && player && player.hp > 0 && combat.status === "active"
  const unavailable: CombatDockAction[] = []
  if (!combat.actionRemaining) unavailable.push("attack", "dash")
  if (!moves.length) unavailable.push("dash")
  if (chosen?.dashOnly || !moves.some((cell) => !cell.dashOnly)) unavailable.push("move")
  const chance = target && previewHitChanceForTarget(combat, target.id, gearDiceBonus)
  const turn =
    actor?.team === "player"
      ? EXPLORE_COMBAT_COPY.yourTurn
      : EXPLORE_COMBAT_COPY.theirTurn(actor?.name ?? "Foe")
  const region = useRef<HTMLDivElement>(null)
  useEffect(() => {
    region.current?.focus()
  }, [])
  useEffect(() => {
    // A disabled action button loses focus when the turn changes.
    if (document.activeElement === document.body) region.current?.focus()
  }, [actor?.id, combat.actionRemaining])

  function dispatch(
    verb: PlayerAction["verb"],
    source: "combat" | "typed",
    extra?: Partial<PlayerAction>,
  ) {
    onPlayerAction({ id: crypto.randomUUID(), sessionId, source, verb, clientTurn, ...extra })
  }

  function act(
    dock: CombatDockAction,
    source: "combat" | "typed",
    enemy = target,
    cell = chosen,
    stance?: string,
  ): CommandResult {
    if (!canAct) return "Wait for your turn."
    if (dock === "attack" && !combat.actionRemaining) return "You already acted."
    switch (dock) {
      case "attack":
      case "talk":
        if (!enemy) return "Choose a living target."
        dispatch(dock, source, {
          target: { kind: "enemy", id: enemy.id },
          ...(stance ? { choiceId: "boss_stance_" + stance } : {}),
        })
        break
      case "move":
      case "dash": {
        if (dock === "dash" && !combat.actionRemaining) return "You already acted."
        const dest = cell ?? moves.find((m) => dock === "dash" || !m.dashOnly)
        if (!dest || (dock === "move" && dest.dashOnly)) return EXPLORE_COMBAT_COPY.tooFar
        dispatch("move", source, {
          target: { kind: "cell", id: dest.id },
          ...(dock === "dash" ? { choiceId: COMBAT_DASH_CHOICE } : {}),
        })
        setDestination("")
        break
      }
      case "cast":
        dispatch("cast", source)
        break
      case "item":
        dispatch("use_item", source)
        break
      case "end_turn":
        dispatch("wait", source, { choiceId: COMBAT_END_TURN_CHOICE })
        break
    }
    return true
  }

  function run(text: string): CommandResult {
    const command = commandText(text)
    if (
      combat.status === "fled" &&
      command === commandText(EXPLORE_COMBAT_COPY.catchBreath) &&
      !disabled
    ) {
      dispatch("wait", "typed", { choiceId: "explore_combat_recover" })
      return true
    }
    if (!canAct) return "Wait for your turn."
    const stance = stanceForCommand(command)
    if (stance && boss && combat.bossDef) return act("attack", "typed", boss, chosen, stance)
    const named = /^(attack|target|talk)(?: to)? (.+)$/.exec(command)
    if (named) {
      const matches = enemies.filter((f, i) =>
        [f.id, f.name, targetLabel(f), "#" + (i + 1)].some(
          (name) => commandText(name) === named[2],
        ),
      )
      if (matches.length !== 1) return "Choose a target by name or number, like “target #1”."
      const enemy = matches[0]!
      if (named[1] === "target") {
        setTargetId(enemy.id)
        return true
      }
      return act(named[1] === "talk" ? "talk" : "attack", "typed", enemy)
    }
    const move = /^(move|dash)(?: to)? (\d+)[, ]+(\d+)$/.exec(command)
    if (move) {
      const cell = moves.find((m) => m.label === move[2] + "," + move[3])
      if (!cell) return EXPLORE_COMBAT_COPY.tooFar
      return act(move[1] === "move" ? "move" : "dash", "typed", target, cell)
    }
    const action = COMBAT_ACTIONS.find((a) => commandText(a.label) === command)
    if (action) return act(action.id, "typed")
    if (command === "wait") return act("end_turn", "typed")
    if (command === "use item") return act("item", "typed")
    return "Use a combat action, a target name with Attack or Talk, or a move such as “move 12,8”."
  }

  useImperativeHandle(commandRef, () => ({ run }))

  return (
    <div
      ref={region}
      tabIndex={-1}
      role="region"
      className={styles.overlay}
      data-testid="explore-combat-overlay"
      aria-label="Combat"
    >
      <p className={styles.banner} role="status" aria-atomic="true">
        {combat.status === "victory" ? EXPLORE_COMBAT_COPY.victory : turn}
        {banner && banner !== turn && " · " + banner}
      </p>
      <CombatInitiativeStrip combat={combat} />
      {combat.bossDef && boss && (
        <ExploreBossArena
          boss={combat.bossDef}
          hpCurrent={boss.hp}
          reducedMotion={reducedMotion}
          disabled={!canAct || !combat.actionRemaining}
          onStance={(stance) => act("attack", "combat", boss, chosen, stance)}
        />
      )}
      <div className={styles.options}>
        <label>
          Target
          <select
            disabled={!canAct}
            value={target?.id ?? ""}
            onChange={(event) => setTargetId(event.target.value)}
          >
            {enemies.map((f) => (
              <option key={f.id} value={f.id}>
                {targetLabel(f)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Move to row, column
          <select
            disabled={!canAct || !moves.length}
            value={chosen?.label ?? ""}
            onChange={(event) => setDestination(event.target.value)}
          >
            <option value="">Toward target</option>
            {moves.map((m) => (
              <option key={m.id} value={m.label}>
                {m.label}
                {m.dashOnly ? " · Dash" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {chance && <CombatHitChanceCard line={chance} rollResult={rollResult} />}
      {hitChanceLine && <p className={styles.rollLabel}>{hitChanceLine}</p>}
      {combat.status === "fled" ? (
        <button
          type="button"
          disabled={disabled}
          className={styles.dockBtn}
          onClick={() => dispatch("wait", "combat", { choiceId: "explore_combat_recover" })}
        >
          {EXPLORE_COMBAT_COPY.catchBreath}
        </button>
      ) : (
        combat.status === "active" && (
          <CombatActionDock
            disabled={!canAct}
            unavailable={unavailable}
            onAction={(dock) => act(dock, "combat")}
          />
        )
      )}
      {!commandRef && (
        <CommandForm
          label="Combat command"
          hint="Type an action, such as Attack or End turn."
          run={run}
          disabled={disabled}
        />
      )}
    </div>
  )
}
