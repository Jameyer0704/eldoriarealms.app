"use client"

import Image from "next/image"
import { useState } from "react"
import { EMPTY_SATCHEL_VIGNETTE_SRC } from "@/lib/game/item-icons"
import styles from "../satchel/satchel.module.css"

export function EmptySatchel({ onWanderOut }: { onWanderOut?: () => void }) {
  const [vignetteOk, setVignetteOk] = useState(true)

  return (
    <section className={styles.emptyState} aria-label="Satchel">
      <div className={styles.emptyVignette} aria-hidden>
        {vignetteOk ? (
          <Image
            src={EMPTY_SATCHEL_VIGNETTE_SRC}
            alt=""
            width={140}
            height={140}
            className={styles.emptyVignetteImg}
            onError={() => setVignetteOk(false)}
          />
        ) : (
          <span className={styles.emptyVignetteFallback} aria-hidden>
            🎒
          </span>
        )}
      </div>
      <h3 className={styles.emptyHeading}>Your satchel is light</h3>
      <p className={styles.emptyBody}>
        Nothing rests here yet. The harbor keeps small wonders for those who wander.
      </p>
      {onWanderOut && (
        <button type="button" className={styles.emptyCta} onClick={onWanderOut}>
          Wander out
        </button>
      )}
    </section>
  )
}