"use client"

import type { SceneLayerSet } from "@/components/scene/scene-types"
import styles from "@/components/scene/scene-stage.module.css"
import { cn } from "@/lib/utils"
import Image from "next/image"
import type { CSSProperties } from "react"

export function ScenePlateStack({
  layers,
  parallax,
  className,
  slideIn,
  style,
}: {
  layers: SceneLayerSet
  parallax: boolean
  className?: string
  slideIn?: boolean
  style?: CSSProperties
}) {
  return (
    <div
      className={cn(styles.plateLayer, slideIn && styles.slideIn, className)}
      style={style}
    >
      {layers.bg ? (
        <PlateImageLayer
          src={layers.bg}
          mobileSrc={layers.mobileBg}
          alt=""
          driftClass={parallax ? styles.driftBg : undefined}
          sizes="(max-width: 639px) 100vw, (max-width: 1200px) 90vw, 1280px"
        />
      ) : null}
      {layers.mid ? (
        <PlateImageLayer
          src={layers.mid}
          alt=""
          driftClass={parallax ? styles.driftMid : undefined}
          sizes="(max-width: 639px) 100vw, 1280px"
          className="z-[1]"
        />
      ) : null}
      {layers.fg ? (
        <PlateImageLayer
          src={layers.fg}
          alt=""
          driftClass={parallax ? styles.driftFg : undefined}
          sizes="(max-width: 639px) 100vw, 1280px"
          className="z-[2]"
        />
      ) : null}
    </div>
  )
}

function PlateImageLayer({
  src,
  mobileSrc,
  alt,
  driftClass,
  sizes,
  className,
}: {
  src: string
  mobileSrc?: string
  alt: string
  driftClass?: string
  sizes: string
  className?: string
}) {
  return (
    <picture className={cn("absolute inset-0", driftClass, className)}>
      {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={styles.plateImage}
        draggable={false}
        unoptimized
      />
    </picture>
  )
}