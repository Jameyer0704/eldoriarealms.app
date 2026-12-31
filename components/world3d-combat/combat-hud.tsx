"use client"

import { CombatPanel } from "@/components/combat/combat-panel"
import type { CombatActionRequest } from "@/lib/game/combat/types"
import type { CombatSceneState, CombatSession } from "@/lib/world3d/combat3d"
import { sceneAc } from "@/lib/world3d/combat3d"
import styles from "./combat3d.module.css"

export function CombatHud({
  session,
  state,
  onAction,
  onEndTurn,
  onContinue,
}: {
  session: CombatSession
  state: CombatSceneState
  onAction: (action: CombatActionRequest) => void
  onEndTurn: () => void
  onContinue?: () => void
}) {
  const yourTurn =
    session.encounter.status === "active" &&
    session.encounter.fighters.find((fighter) => fighter.id === session.encounter.order[session.encounter.turnIndex])
      ?.team === "player"

  return (
    <>
      <div className={styles.topBar}>
        <div className={styles.banner} data-tone={state.banner?.tone ?? "player"} data-testid="combat-turn-banner">
          {state.banner?.text ?? "Combat"} · Round {state.round}
        </div>
        <button
          type="button"
          className={styles.endTurn}
          data-testid="combat-end-turn"
          disabled={!yourTurn || session.presenting}
          onClick={onEndTurn}
        >
          End turn · {session.moveLeft * 5} ft left
        </button>
        <ol className={styles.initiative} data-testid="combat3d-initiative" aria-label="Initiative order">
          {state.order.map((id) => {
            const unit = state.units.find((entry) => entry.id === id)
            if (!unit) return null
            return (
              <li
                key={id}
                className={styles.chip}
                data-active={unit.active ? "true" : "false"}
                data-down={unit.hp <= 0 ? "true" : "false"}
              >
                {unit.name}
              </li>
            )
          })}
        </ol>
      </div>

      {state.hover.label && state.hover.targetName ? (
        <div className={styles.hoverCard} data-testid="combat-hit-chance">
          {state.hover.targetName}: {state.hover.label}
        </div>
      ) : session.targeting === "attack" || session.targeting === "spell" ? (
        <div className={styles.hoverCard} data-testid="combat-targeting-hint">
          {session.targeting === "spell" ? "Choose a spell target" : "Choose an attack target"}
        </div>
      ) : null}

      {state.critFlash ? <div className={styles.crit} data-testid="combat-crit-flash" /> : null}

      <div className={styles.bottom}>
        <div className={styles.side}>
          <p className={styles.notice} data-testid="combat3d-notice">
            {session.notice}
            {yourTurn ? ` · Move ${session.moveLeft * 5} ft left` : ""}
          </p>
        </div>
        {state.outcome ? null : (
          <div className={styles.panelWrap}>
            <CombatPanel
              encounter={session.encounter}
              player={{
                name: session.player.name,
                hp: session.player.hp,
                maxHp: session.player.maxHp,
                ac: sceneAc(session),
                spellSlots: session.player.spellSlots,
                spellSlotsMax: session.player.spellSlotsMax,
              }}
              inventory={session.inventory}
              spells={session.spells}
              busy={session.presenting || !yourTurn}
              onAction={onAction}
            />
          </div>
        )}
      </div>

      {state.outcome ? (
        <div className={styles.outcome} data-testid="combat3d-outcome">
          <div className={styles.outcomeCard}>
            <h2>
              {state.outcome === "victory" ? "Victory" : state.outcome === "fled" ? "Escaped" : "Defeat"}
            </h2>
            {state.outcome === "victory" ? (
              <p>
                {session.encounter.xp} XP · {session.encounter.gold} gp
                {session.encounter.loot.length
                  ? ` · ${session.encounter.loot.map((item) => item.name).join(", ")}`
                  : ""}
              </p>
            ) : (
              <p>{session.encounter.lastFeedback?.text}</p>
            )}
            {onContinue ? (
              <button type="button" className={styles.start} onClick={onContinue} style={{ position: "static", transform: "none" }}>
                Continue
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
