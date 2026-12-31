"use client"

import Image from "next/image"
import { useState } from "react"
import { resolveStageEnemyPortrait } from "@/lib/art/stage-portraits"
import type { SceneStageCombat } from "@/components/stage/types"
import styles from "./scene-stage.module.css"

export function CombatSlot({ combat }: { combat: SceneStageCombat }) {
  const resolved = resolveStageEnemyPortrait(combat.enemyId ?? combat.name)
  const src = combat.portraitSrc || resolved.src
  const [broken, setBroken] = useState(false)
  const maxHp = Math.max(1, combat.maxHp)
  const hp = Math.min(maxHp, Math.max(0, combat.hp))
  const pct = Math.round((hp / maxHp) * 100)

  return (
    <aside className={styles.combat} data-testid="stage-combat" aria-label={`${combat.name} combat`}>
      <div className={styles.combatPortrait}>
        {src && !broken ? (
          <Image
            src={src}
            alt=""
            fill
            sizes="96px"
            className={styles.combatImage}
            unoptimized
            onError={() => setBroken(true)}
          />
        ) : (
          <span className={styles.combatMonogram} aria-hidden>
            {combat.name.trim()[0]?.toUpperCase() ?? "?"}
          </span>
        )}
      </div>
      <div className={styles.combatMeta}>
        <p className={styles.combatName}>{combat.name}</p>
        <div
          className={styles.hpTrack}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={maxHp}
          aria-valuenow={hp}
          aria-label={`${combat.name} hit points`}
        >
          <span className={styles.hpFill} style={{ width: `${pct}%` }} />
        </div>
        <p className={styles.hpText}>
          {hp} / {maxHp}
        </p>
      </div>
    </aside>
  )
}
