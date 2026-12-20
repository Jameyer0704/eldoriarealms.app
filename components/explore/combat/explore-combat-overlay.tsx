"use client"

import { useMemo } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import { activeFighter, playerFighter } from "@/lib/game/explore/combat-initiative"
import { previewHitChanceForTarget } from "@/lib/game/explore/combat-resolve"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import type { PlayerAction } from "@/lib/game/explore/schema"
import { CombatActionDock, type CombatDockAction } from "./combat-action-dock"
import { CombatHitChanceCard } from "./combat-hit-chance-card"
import { CombatInitiativeStrip } from "./combat-initiative-strip"
import { ExploreBossArena } from "./explore-boss-arena"
import styles from "./combat.module.css"

export interface ExploreCombatOverlayProps {
  combat: ExploreCombatPhase
  banner?: string
  hitChanceLine?: string
  rollResult?: { d20: number; total: number; success: boolean }
  gearDiceBonus?: number
  selectedTargetId?: string
  onPlayerAction?: (action: PlayerAction) => void
  sessionId: string
  clientTurn: number
}

function uuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID()
  return `combat-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function ExploreCombatOverlay({
  combat,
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
  const isPlayerTurn = actor?.team === "player"
  const bossFighter = combat.fighters.find((f) => f.bossId && f.hp > 0)

  const line = useMemo(() => {
    if (hitChanceLine) return hitChanceLine
    const targetId = selectedTargetId ?? combat.fighters.find((f) => f.team === "enemy" && f.hp > 0)?.id
    if (!targetId) return null
    return previewHitChanceForTarget(combat, targetId, gearDiceBonus)
  }, [combat, gearDiceBonus, hitChanceLine, selectedTargetId])

  const turnBanner =
    banner ??
    (isPlayerTurn ? EXPLORE_COMBAT_COPY.yourTurn : EXPLORE_COMBAT_COPY.theirTurn(actor?.name ?? "Foe"))

  const dispatch = (verb: PlayerAction["verb"], extra?: Partial<PlayerAction>) => {
    onPlayerAction?.({
      id: uuid(),
      sessionId,
      source: "combat",
      verb,
      clientTurn,
      ...extra,
    })
  }

  const onDock = (dock: CombatDockAction) => {
    if (!isPlayerTurn) return
    switch (dock) {
      case "attack": {
        const target = combat.fighters.find((f) => f.team === "enemy" && f.hp > 0)
        if (!target) return
        dispatch("attack", { target: { kind: "enemy", id: target.id } })
        break
      }
      case "cast":
        dispatch("cast")
        break
      case "item":
        dispatch("use_item")
        break
      case "dash":
        dispatch("move", {
          choiceId: "explore_combat_dash",
          target: { kind: "cell", id: `${actor?.cell.row ?? 0},${actor?.cell.col ?? 0}` },
        })
        break
      case "talk":
        dispatch("talk")
        break
      case "end_turn":
        dispatch("wait", { choiceId: "explore_combat_end_turn" })
        break
      default:
        break
    }
  }

  const player = playerFighter(combat)

  return (
    <div className={styles.overlay} data-testid="explore-combat-overlay" aria-label="Combat">
      <p className={styles.banner} role="status">
        {turnBanner}
      </p>
      <CombatInitiativeStrip combat={combat} />
      {combat.bossDef && bossFighter ? (
        <ExploreBossArena
          boss={combat.bossDef}
          hpCurrent={bossFighter.hp}
          reducedMotion={reducedMotion}
          onStance={(stance) => {
            dispatch("attack", {
              choiceId: `boss_stance_${stance}`,
              target: { kind: "enemy", id: bossFighter.id },
            })
          }}
        />
      ) : null}
      {line ? <CombatHitChanceCard line={line} rollResult={rollResult} reducedMotion={reducedMotion} /> : null}
      {combat.status === "victory" ? (
        <p className={styles.banner}>{EXPLORE_COMBAT_COPY.victory}</p>
      ) : combat.status === "fled" ? (
        <button type="button" className={styles.dockBtn} onClick={() => dispatch("wait", { choiceId: "explore_combat_recover" })}>
          {EXPLORE_COMBAT_COPY.catchBreath}
        </button>
      ) : (
        <CombatActionDock disabled={!isPlayerTurn || !player || player.hp <= 0} onAction={onDock} />
      )}
    </div>
  )
}