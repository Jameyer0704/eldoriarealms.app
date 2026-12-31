"use client"

import { useMemo, useState } from "react"
import { canCastSpell } from "@/lib/game/combat/slots"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import type { CombatActionKind } from "@/lib/game/combat/types"
import type { CombatPanelProps } from "@/components/combat/types"
import { cn } from "@/lib/utils"
import styles from "./combat.module.css"

const ACTIONS: Array<{ kind: CombatActionKind; label: string; hint: string }> = [
  { kind: "attack", label: "Attack", hint: "Weapon strike" },
  { kind: "spell", label: "Spell", hint: "Uses slots" },
  { kind: "defend", label: "Defend", hint: "+2 AC this round" },
  { kind: "item", label: "Item", hint: "Drink or use" },
  { kind: "flee", label: "Flee", hint: "Break away" },
]

function slotLine(slots: Record<string, number>, max: Record<string, number>): string {
  const keys = Object.keys(max).sort()
  if (!keys.length) return "No slots"
  return keys.map((level) => `L${level} ${slots[level] ?? 0}/${max[level]}`).join(" · ")
}

export function CombatPanel({
  encounter,
  player,
  inventory,
  spells,
  busy = false,
  reducedMotion: reducedMotionProp,
  className,
  onAction,
  onContinue,
}: CombatPanelProps) {
  const systemReduced = useReducedMotion()
  const reducedMotion = reducedMotionProp ?? systemReduced
  const [menu, setMenu] = useState<"spell" | "item" | null>(null)
  const enemy = encounter.fighters.find((fighter) => fighter.team === "enemy")
  const activeId = encounter.order[encounter.turnIndex]
  const usableItems = inventory.filter(
    (item) => (item.quantity ?? 1) > 0 && Boolean(item.healExpr),
  )
  const yourTurn =
    encounter.status === "active" &&
    encounter.fighters.find((fighter) => fighter.id === activeId)?.team === "player"
  const locked = busy || !yourTurn

  const rollText = useMemo(() => {
    const roll = encounter.lastRoll
    if (!roll) return null
    const mods = roll.modifiers
      .map((mod) => `${mod.label} ${mod.value >= 0 ? "+" : ""}${mod.value}`)
      .join(" · ")
    const vs = roll.targetAc != null ? ` vs AC ${roll.targetAc}` : ""
    return `d20 ${roll.natural}${mods ? ` · ${mods}` : ""} = ${roll.total}${vs}`
  }, [encounter.lastRoll])

  function choose(kind: CombatActionKind) {
    if (locked) return
    if (kind === "spell") {
      setMenu((current) => (current === "spell" ? null : "spell"))
      return
    }
    if (kind === "item") {
      setMenu((current) => (current === "item" ? null : "item"))
      return
    }
    setMenu(null)
    if (kind === "attack") onAction({ kind: "attack", targetId: enemy?.id })
    else if (kind === "defend") onAction({ kind: "defend" })
    else onAction({ kind: "flee" })
  }

  return (
    <section
      className={cn(styles.panel, className)}
      data-testid="combat-panel"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      aria-label="Combat"
    >
      <div className={styles.header}>
        <p className={styles.kicker}>Combat</p>
        <p className={styles.round}>Round {encounter.round}</p>
      </div>

      <ol className={styles.turnOrder} data-testid="combat-turn-order" aria-label="Turn order">
        {encounter.order.map((id) => {
          const fighter = encounter.fighters.find((entry) => entry.id === id)
          if (!fighter) return null
          return (
            <li
              key={id}
              className={styles.turnChip}
              data-active={id === activeId && encounter.status === "active" ? "true" : "false"}
            >
              {fighter.name}
              {fighter.hp <= 0 ? " · down" : ""}
            </li>
          )
        })}
      </ol>

      {enemy?.intent && encounter.status === "active" ? (
        <p className={styles.intent} data-testid="combat-intent">
          {enemy.name}: {enemy.intent.label}
        </p>
      ) : null}

      <div className={styles.stats}>
        <span>
          HP <strong>{player.hp}/{player.maxHp}</strong>
        </span>
        <span>
          AC <strong>{player.ac}</strong>
        </span>
        <span>
          Slots <strong>{slotLine(player.spellSlots, player.spellSlotsMax)}</strong>
        </span>
      </div>

      {encounter.lastRoll ? (
        <div className={styles.diceRow}>
          <span
            className={styles.d20}
            data-testid="combat-d20-pill"
            data-rolling={reducedMotion ? "false" : "true"}
            aria-label={`Natural ${encounter.lastRoll.natural}`}
          >
            {encounter.lastRoll.natural}
          </span>
          <p className={styles.breakdown}>{rollText}</p>
        </div>
      ) : null}

      {encounter.lastFeedback ? (
        <p className={styles.feedback} data-kind={encounter.lastFeedback.kind} role="status">
          {encounter.lastFeedback.text}
        </p>
      ) : null}

      {encounter.status === "active" ? (
        <>
          <div className={styles.actions} role="group" aria-label="Combat actions">
            {ACTIONS.map((action) => (
              <button
                key={action.kind}
                type="button"
                className={styles.actionCard}
                data-testid="combat-action-card"
                disabled={locked || (action.kind === "item" && usableItems.length === 0) || (action.kind === "spell" && spells.length === 0)}
                onClick={() => choose(action.kind)}
              >
                <span className={styles.actionLabel}>{action.label}</span>
                <span className={styles.actionHint}>{action.hint}</span>
              </button>
            ))}
          </div>

          {menu === "spell" ? (
            <div className={styles.submenu} aria-label="Spells">
              {spells.map((spell) => {
                const allowed = canCastSpell(player.spellSlots, spell.level)
                return (
                  <button
                    key={spell.id}
                    type="button"
                    className={styles.subButton}
                    disabled={locked || !allowed}
                    onClick={() => {
                      setMenu(null)
                      onAction({ kind: "spell", spellId: spell.id, targetId: enemy?.id })
                    }}
                  >
                    {spell.name}
                    {spell.level > 0 ? ` · L${spell.level}` : " · cantrip"}
                    {!allowed ? " · no slot" : ""}
                  </button>
                )
              })}
            </div>
          ) : null}

          {menu === "item" ? (
            <div className={styles.submenu} aria-label="Items">
              {usableItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.subButton}
                  disabled={locked}
                  onClick={() => {
                    setMenu(null)
                    onAction({ kind: "item", itemId: item.id })
                  }}
                >
                  {item.name}
                  {(item.quantity ?? 1) > 1 ? ` ×${item.quantity}` : ""}
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <div className={styles.outcome} data-testid="combat-outcome">
          <h3>
            {encounter.status === "victory"
              ? "Victory"
              : encounter.status === "fled"
                ? "Escaped"
                : "Defeat"}
          </h3>
          {encounter.status === "victory" ? (
            <>
              <p>
                {encounter.xp} XP · {encounter.gold} gp
              </p>
              <ul className={styles.loot}>
                {encounter.loot.map((item) => (
                  <li key={item.id}>
                    {item.name}
                    {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{encounter.lastFeedback?.text}</p>
          )}
          {onContinue ? (
            <button type="button" className={styles.continue} onClick={onContinue}>
              Continue
            </button>
          ) : null}
        </div>
      )}
    </section>
  )
}
