"use client"

import Image from "next/image"
import { useState } from "react"
import styles from "./journal.module.css"

const EMPTY_VIGNETTES: Partial<Record<"quests" | "places" | "choices", string>> = {
  quests: "/images/eldoria/cartoon/ui/empty-quests.webp",
  places: "/images/eldoria/cartoon/ui/empty-places.webp",
  choices: "/images/eldoria/cartoon/ui/empty-choices.webp",
}

const GLYPHS: Record<string, string> = {
  quests: "✦",
  places: "🗺️",
  choices: "🕯️",
}

export function JournalEmpty({
  variant = "quests",
  heading,
  body,
  ctaLabel,
  onCta,
}: {
  variant?: "quests" | "places" | "choices"
  heading?: string
  body: string
  ctaLabel?: string
  onCta?: () => void
}) {
  const [imageOk, setImageOk] = useState(true)
  const src = EMPTY_VIGNETTES[variant]
  const title = heading ?? body

  return (
    <section className={styles.emptyFrame} aria-label={title}>
      <div className={styles.emptyVignette} aria-hidden>
        {src && imageOk ? (
          <Image
            src={src}
            alt=""
            width={140}
            height={140}
            className={styles.emptyVignetteImg}
            onError={() => setImageOk(false)}
          />
        ) : (
          <span className={styles.emptyGlyph}>{GLYPHS[variant] ?? "✦"}</span>
        )}
      </div>
      {heading ? <h3 className={styles.emptyHeading}>{heading}</h3> : null}
      <p className={styles.emptyBody}>{body}</p>
      {ctaLabel && onCta ? (
        <button type="button" className={styles.emptyCta} onClick={onCta}>
          {ctaLabel}
        </button>
      ) : null}
    </section>
  )
}