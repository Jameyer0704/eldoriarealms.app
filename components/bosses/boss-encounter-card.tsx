"use client"

import { useEffect, useMemo, useState } from "react"
import {
  bossKeyartMobilePath,
  bossPhaseDef,
  bossSpriteFallbackChain,
  phaseFromHp,
  type BossDef,
  type BossTelegraph,
  type PlayerStance,
} from "@/lib/game/bosses"
import { BossPhaseBar } from "./boss-phase-bar"
import { BossTelegraphOverlay } from "./boss-telegraph"
import styles from "./bosses.module.css"

function bossMonogram(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export interface BossEncounterCardProps {
  boss: BossDef
  hpCurrent?: number
  telegraph?: BossTelegraph | null
  reducedMotion?: boolean
  disabled?: boolean
  stanceChance?: (stance: PlayerStance) => number | undefined
  onStance?: (stance: PlayerStance) => void
}

export function BossEncounterCard({
  boss,
  hpCurrent = boss.hpMax,
  telegraph: telegraphProp,
  reducedMotion = false,
  stanceChance,
  onStance,
}: BossEncounterCardProps) {
  const [bgBroken, setBgBroken] = useState(false)
  const [spriteBroken, setSpriteBroken] = useState(false)
  const [spriteIndex, setSpriteIndex] = useState(0)

  const phase = phaseFromHp(hpCurrent, boss.hpMax, boss.phaseMode)
  const phaseDef = bossPhaseDef(boss, phase)
  const telegraph = telegraphProp ?? phaseDef?.telegraph ?? null
  const telegraphActive = Boolean(telegraph)

  const phaseName = useMemo(() => phaseDef?.name, [phaseDef])

  const keyartSrc = bossKeyartMobilePath(boss.artSlug)
  const spriteChain = useMemo(
    () => bossSpriteFallbackChain(boss.artSlug, phase, telegraphActive),
    [boss.artSlug, phase, telegraphActive],
  )

  useEffect(() => {
    setSpriteIndex(0)
    setSpriteBroken(false)
  }, [spriteChain.join("|")])

  const spriteSrc = spriteChain[spriteIndex] ?? spriteChain[0]

  const onSpriteError = () => {
    if (spriteIndex + 1 < spriteChain.length) {
      setSpriteIndex((i) => i + 1)
    } else {
      setSpriteBroken(true)
    }
  }

  return (
    <article className={styles.card} data-testid="boss-encounter-card">
      <header className={styles.header}>
        <h2 className={styles.title}>
          {boss.name} · {boss.epithet}
        </h2>
        <p className={styles.subtitle}>
          {boss.act} · {boss.location}
        </p>
      </header>

      <div className={styles.artFrame}>
        {!bgBroken ? (
          <img
            className={styles.keyart}
            src={keyartSrc}
            alt=""
            onError={() => setBgBroken(true)}
          />
        ) : (
          <div className={styles.keyartFallback} aria-hidden />
        )}
        {!spriteBroken ? (
          <img
            className={styles.sprite}
            src={spriteSrc}
            alt=""
            onError={onSpriteError}
          />
        ) : (
          <div className={styles.spriteFallback} role="img" aria-label={boss.name}>
            <span className={styles.monogram}>{bossMonogram(boss.name)}</span>
          </div>
        )}
      </div>

      <BossPhaseBar
        boss={boss}
        hpCurrent={hpCurrent}
        phase={phase}
        phaseName={phaseName}
      />

      {telegraph ? (
        <BossTelegraphOverlay
          telegraph={telegraph}
          reducedMotion={reducedMotion}
        />
      ) : null}

      {phaseDef ? (
        <p className={styles.subtitle}>{stanceChance ? "Choose a stance to attack. Countering the current phase grants +2 to hit." : phaseDef.attackSummary}</p>
      ) : null}

      <div className={styles.dock} aria-label="Boss stance choices">
        {(["risk", "wit", "heart"] as const).map((stance) => (
          <button
            key={stance}
            type="button"
            className={styles.dockBtn}
            onClick={() => onStance?.(stance)}
          >
            {stance === "risk" ? "Strike" : stance === "wit" ? "Exploit" : "Duet"}
            {stanceChance?.(stance) !== undefined && ` · ${stanceChance(stance)}%`}
          </button>
        ))}
      </div>
    </article>
  )
}