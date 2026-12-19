"use client"

import Image from "next/image"
import { useState, type ReactNode } from "react"
import styles from "./empty-states.module.css"

export function EmptyStateFrame({
  heading,
  body,
  glyph,
  imageSrc,
  ctaLabel,
  onCta,
  children,
}: {
  heading: string
  body: string
  glyph: string
  imageSrc?: string
  ctaLabel?: string
  onCta?: () => void
  children?: ReactNode
}) {
  const [imageOk, setImageOk] = useState(true)
  const showImage = imageSrc && imageOk

  return (
    <section className={styles.frame} aria-label={heading}>
      <div className={styles.glyph} aria-hidden>
        {showImage ? (
          <Image
            src={imageSrc}
            alt=""
            width={140}
            height={140}
            className={styles.vignetteImg}
            onError={() => setImageOk(false)}
          />
        ) : (
          glyph
        )}
      </div>
      <h3 className={styles.heading}>{heading}</h3>
      <p className={styles.body}>{body}</p>
      {children}
      {ctaLabel && onCta ? (
        <button type="button" className={styles.cta} onClick={onCta}>
          {ctaLabel}
        </button>
      ) : null}
    </section>
  )
}