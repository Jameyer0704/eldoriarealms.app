"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { chebyshevDistance, inAttackRange } from "@/lib/game/explore/combat-grid"
import { attackHitChancePercent } from "@/lib/game/explore/combat-hit"
import { activeFighter, playerFighter } from "@/lib/game/explore/combat-initiative"
import { CANTRIP_RANGE, stanceBonus } from "@/lib/game/explore/combat-resolve"
import {
  COMBAT_DASH_CHOICE,
  COMBAT_END_TURN_CHOICE,
  COMBAT_FLEE_CHOICE,
  type CombatActionResult,
  type ExploreCombatPhase,
} from "@/lib/game/explore/combat-types"
import type { PlayerAction } from "@/lib/game/explore/schema"
import { CombatActionDock, type CombatDockAction } from "./combat-action-dock"
import { CombatHitChanceCard } from "./combat-hit-chance-card"
import { CombatInitiativeStrip } from "./combat-initiative-strip"
import { ExploreBossArena } from "./explore-boss-arena"
import styles from "./combat.module.css"

export interface ExploreCombatOverlayProps {
  combat: ExploreCombatPhase
  walkable: string[]
  banner?: string
  hint?: string
  rollResult?: CombatActionResult["roll"]
  disabled: boolean
  onPlayerAction: (action: PlayerAction) => void
  sessionId: string
}

export function ExploreCombatOverlay({
  combat,
  walkable,
  banner,
  hint,
  rollResult,
  disabled,
  onPlayerAction,
  sessionId,
}: ExploreCombatOverlayProps) {
  const reducedMotion = useReducedMotion()
  const player = playerFighter(combat)!
  const foe = combat.fighters.find((f) => f.team === "enemy" && f.hp > 0)
  const target = foe && { kind: "enemy" as const, id: foe.id }
  const active = combat.status === "active" && !!foe
  const blocked = disabled || !active || activeFighter(combat)?.id !== player.id || !player.hp
  const distance = foe ? chebyshevDistance(player.cell, foe.cell) : 0
  const adjacent = !!foe && inAttackRange(walkable, player.cell, foe.cell)
  const canCast =
    !!foe &&
    !!player.cantrip &&
    !!combat.actionRemaining &&
    inAttackRange(walkable, player.cell, foe.cell, CANTRIP_RANGE)
  const canAttack = adjacent && !!(combat.actionRemaining || combat.extraAttacksRemaining)
  const attacks = combat.actionRemaining
    ? (player.attacksPerAction ?? 1)
    : combat.extraAttacksRemaining

  function dispatch(verb: PlayerAction["verb"], choiceId?: string) {
    if (blocked) return
    onPlayerAction({
      id: `${combat.encounterId}-${combat.revision}`,
      sessionId,
      source: "combat",
      clientTurn: combat.revision,
      verb,
      target,
      choiceId,
    })
  }

  function onDock(action: CombatDockAction) {
    switch (action) {
      case "end_turn":
        return dispatch("wait", COMBAT_END_TURN_CHOICE)
      case "withdraw":
        return dispatch("wait", COMBAT_FLEE_CHOICE)
      case "dash":
        return dispatch("move", COMBAT_DASH_CHOICE)
      default:
        return dispatch(action)
    }
  }

  const ability = canCast ? player.cantrip! : player
  const odds =
    foe && (canCast || canAttack)
      ? (bonus: number) => attackHitChancePercent(ability.attackBonus + bonus, foe.ac)
      : null
  return (
    <div className={styles.overlay} data-testid="explore-combat-overlay" aria-label="Combat">
      <CombatInitiativeStrip combat={combat} />
      <div role="status" className={styles.banner}>
        {banner && <strong>{banner}</strong>}
        {hint && <p>{hint.replaceAll("**", "")}</p>}
      </div>
      {active && foe && combat.bossDef && (
        <fieldset disabled={blocked || (!canAttack && !canCast)}>
          <ExploreBossArena
            boss={combat.bossDef}
            hpCurrent={foe.hp}
            reducedMotion={reducedMotion}
            stanceChance={(stance) => odds?.(stanceBonus(combat, foe, `boss_stance_${stance}`))}
            onStance={(stance) => dispatch(canCast ? "cast" : "attack", `boss_stance_${stance}`)}
          />
        </fieldset>
      )}
      {active && foe && (
        <>
          <p className="text-center text-sm">
            {distance * 5} ft away · {combat.movementRemaining * 5} ft left · {attacks}{" "}
            {attacks === 1 ? "attack" : "attacks"} left
          </p>
          <CombatHitChanceCard
            line={[
              canAttack &&
                `Attack ${player.damageExpr} · ${attackHitChancePercent(player.attackBonus, foe.ac)}% to hit`,
              canCast && `Cantrip ${player.cantrip!.damageExpr} · ${odds!(0)}% to hit`,
              !attacks && "End your turn to act again.",
              !!attacks && !canAttack && !canCast && "Close the distance or end your turn.",
            ]
              .filter(Boolean)
              .join(" / ")}
            rollResult={rollResult}
            reducedMotion={reducedMotion}
          />
          <CombatActionDock
            disabled={blocked}
            onAction={onDock}
            enabled={{
              attack: canAttack,
              cast: player.cantrip ? canCast : undefined,
              move: !adjacent && combat.movementRemaining > 0,
              dash: !adjacent && !!(combat.actionRemaining || combat.bonusActionRemaining),
              end_turn: true,
              withdraw: true,
            }}
          />
        </>
      )}
    </div>
  )
}
