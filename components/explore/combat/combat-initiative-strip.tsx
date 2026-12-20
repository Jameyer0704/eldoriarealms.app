"use client"

import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { activeFighter } from "@/lib/game/explore/combat-initiative"
import styles from "./combat.module.css"

export interface CombatInitiativeStripProps {
  combat: ExploreCombatPhase
}

export function CombatInitiativeStrip({ combat }: CombatInitiativeStripProps) {
  const active = activeFighter(combat)
  return (
    <div className={styles.strip} role="list" aria-label="Initiative order" data-testid="combat-initiative-strip">
      {combat.order.map((id) => {
        const f = combat.fighters.find((x) => x.id === id)
        if (!f || f.hp <= 0) return null
        const label = f.team === "player" ? "You" : f.name
        const isActive = active?.id === f.id
        return (
          <div
            key={id}
            role="listitem"
            className={[
              styles.portrait,
              f.team === "player" ? styles.portraitPlayer : "",
              isActive ? styles.portraitActive : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-current={isActive ? "true" : undefined}
            title={f.name}
          >
            {label} · {f.hp}/{f.maxHp} HP
            <span>Row {f.cell.row + 1}, column {f.cell.col + 1}</span>
          </div>
        )
      })}
    </div>
  )
}