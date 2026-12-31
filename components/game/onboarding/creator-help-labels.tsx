"use client"

import { useState } from "react"
import {
  CREATOR_CLASS_HELP,
  CREATOR_RACE_HELP,
  recommendedCreatorPicks,
} from "@/lib/game/content/rules-glossary"
import styles from "./onboarding.module.css"

/** Labels only. Does not change creator state or save fields. */
export function CreatorHelpLabels() {
  const picks = recommendedCreatorPicks()
  const [open, setOpen] = useState(true)

  return (
    <section className={styles.creator} data-testid="learn-creator-help" aria-labelledby="learn-creator-help-title">
      <p className={styles.kicker}>New to this?</p>
      <h2 id="learn-creator-help-title" className={styles.title}>
        Race and class, in plain words
      </h2>
      <p className={styles.body}>
        A good first pair is {picks.race.name} and {picks.class.name}. You can still pick anyone.
        These notes do not change the creator.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.ghost} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Hide descriptions" : "Show descriptions"}
        </button>
      </div>
      {open ? (
        <div className={styles.creatorGrid}>
          <div>
            <p className={styles.kicker}>Races</p>
            {CREATOR_RACE_HELP.map((row) => (
              <p key={row.id} className={styles.pick}>
                <strong>{row.name}</strong>
                {row.beginnerRecommended ? <span className={styles.recommend}> Recommended</span> : null}
                <span className={styles.muted}> {row.blurb}</span>
              </p>
            ))}
          </div>
          <div>
            <p className={styles.kicker}>Classes</p>
            {CREATOR_CLASS_HELP.map((row) => (
              <p key={row.id} className={styles.pick}>
                <strong>{row.name}</strong>
                {row.beginnerRecommended ? <span className={styles.recommend}> Recommended</span> : null}
                <span className={styles.muted}> {row.blurb}</span>
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
