"use client"

import type { SpellDef } from "@/lib/game/magic"
import { GRIMOIRE_COPY, canCastDuetSpell, duetSpellUnlocked } from "@/lib/game/magic"
import type { RomanceStage } from "@/lib/game/bonds"
import styles from "./spell-card.module.css"

export interface SpellCardProps {
  spell: SpellDef
  known?: boolean
  spellSlots?: number
  overchargeAvailable?: boolean
  /** Linked NPC display name for duet spells. */
  duetNpcName?: string
  bondStage?: RomanceStage
  npcPresent?: boolean
  onCast?: (spellId: string) => void
}

export function SpellCard({
  spell,
  known = true,
  spellSlots = 0,
  overchargeAvailable = false,
  duetNpcName,
  bondStage = "stranger",
  npcPresent = false,
  onCast,
}: SpellCardProps) {
  const isDuet = Boolean(spell.duet)
  const duetOk = isDuet
    ? canCastDuetSpell(spell, {
        bondStage,
        npcPresentInScene: npcPresent,
      }).ok
    : true

  const unlocked = !isDuet || duetSpellUnlocked(bondStage)
  const canSpendSlot = isDuet ? duetOk : spellSlots > 0
  const castEnabled =
    known && duetOk && (canSpendSlot || (!isDuet && overchargeAvailable))

  const schoolClass = styles[`school_${spell.school}` as keyof typeof styles] ?? ""

  return (
    <article
      className={`${styles.card} ${schoolClass}`}
      data-tier={spell.tier}
      data-testid={`spell-card-${spell.id}`}
    >
      <header className={styles.header}>
        <h3 className={styles.name}>{spell.name}</h3>
        <span className={styles.tier}>Tier {spell.tier}</span>
      </header>
      <p className={styles.mechanical}>{spell.mechanical}</p>
      <p className={styles.sensory}>{spell.sensory}</p>
      <p className={styles.dc}>DC {spell.dc}</p>

      {isDuet && duetNpcName ? (
        <p className={styles.duetMeta}>
          {unlocked && npcPresent ? (
            <span className={styles.duetReady}>
              {GRIMOIRE_COPY.duetReady(duetNpcName)}
            </span>
          ) : (
            <span className={styles.duetLock}>
              {!unlocked
                ? GRIMOIRE_COPY.duetLock(duetNpcName)
                : `${duetNpcName} must be in the scene.`}
            </span>
          )}
        </p>
      ) : null}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.castBtn}
          disabled={!castEnabled || !onCast}
          data-reply={`${GRIMOIRE_COPY.cast} ${spell.name}`}
          onClick={() => onCast?.(spell.id)}
          aria-label={`${GRIMOIRE_COPY.cast} ${spell.name}`}
        >
          {GRIMOIRE_COPY.cast}
        </button>
        {!isDuet && spellSlots <= 0 && overchargeAvailable ? (
          <span className={styles.overcharge}>{GRIMOIRE_COPY.overcharge}</span>
        ) : null}
      </div>
    </article>
  )
}
