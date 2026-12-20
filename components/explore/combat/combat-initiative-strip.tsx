"use client"

import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { activeFighter } from "@/lib/game/explore/combat-initiative"
import styles from "./combat.module.css"

export function CombatInitiativeStrip({ combat }: { combat: ExploreCombatPhase }) {
  const active = combat.status === "active" ? activeFighter(combat) : null
  return (
    <div
      className={styles.strip}
      role="list"
      aria-label="Initiative order"
      data-testid="combat-initiative-strip"
    >
      {combat.order.map((id) => {
        const f = combat.fighters.find((x) => x.id === id)
        if (!f) return null
        return (
          <div
            key={id}
            role="listitem"
            className={styles.portrait}
            aria-current={active?.id === id || undefined}
          >
            <strong>{f.team === "player" ? "You" : f.name}</strong>
            <span>
              {f.hp}/{f.maxHp} HP · AC {f.ac}
            </span>
            <progress aria-label={`${f.name} hit points`} value={f.hp} max={f.maxHp} />
          </div>
        )
      })}
    </div>
  )
}
