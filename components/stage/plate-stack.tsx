"use client"

import Image from "next/image"
import styles from "./scene-stage.module.css"
import { cn } from "@/lib/utils"

export function PlateStack({
  src,
  previousSrc,
  alt,
  kenBurns,
  preload,
}: {
  src: string
  previousSrc?: string | null
  alt: string
  kenBurns: boolean
  preload?: boolean
}) {
  return (
    <div className={styles.plateStack}>
      {previousSrc ? (
        <div className={cn(styles.plateLayer, styles.plateNear, styles.plateFadeOut)}>
          <Image
            src={previousSrc}
            alt=""
            fill
            sizes="(max-width: 639px) 100vw, 720px"
            className={styles.plateImage}
            unoptimized
          />
        </div>
      ) : null}
      <div
        className={cn(
          styles.plateLayer,
          styles.plateNear,
          previousSrc && styles.plateFadeIn,
          kenBurns && styles.kenBurns,
        )}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 639px) 100vw, 720px"
          className={styles.plateImage}
          unoptimized
          loading={preload ? "eager" : "lazy"}
          fetchPriority={preload ? "high" : "auto"}
        />
      </div>
    </div>
  )
}
