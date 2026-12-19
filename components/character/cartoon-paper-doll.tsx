"use client"

import {
  creatorAssetPath,
  type CartoonCreatorColors,
  type CartoonCreatorLayers,
} from "@/lib/game/cartoon-creator"
import { cn } from "@/lib/utils"
import Image from "next/image"
import styles from "./cartoon-paper-doll.module.css"

function RecolorLayer({
  src,
  alt,
  tint,
  recolor,
  className,
}: {
  src: string
  alt: string
  tint: string
  recolor: boolean
  className?: string
}) {
  if (!recolor) {
    return (
      <div className={cn("absolute inset-0", className)}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain pointer-events-none"
          draggable={false}
          unoptimized
        />
      </div>
    )
  }
  return (
    <div className={cn("absolute inset-0", className)} aria-hidden>
      <Image
        src={src}
        alt=""
        fill
        sizes="(max-width: 768px) 90vw, 45vw"
        className="object-contain pointer-events-none"
        draggable={false}
        unoptimized
      />
      <div
        className="absolute inset-0 object-contain mix-blend-multiply opacity-90"
        style={{
          backgroundColor: tint,
          WebkitMaskImage: `url(${src})`,
          maskImage: `url(${src})`,
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          maskPosition: "center",
        }}
      />
    </div>
  )
}

export function CartoonPaperDoll({
  layers,
  colors,
  className,
  breathe = true,
}: {
  layers: CartoonCreatorLayers
  colors: CartoonCreatorColors
  className?: string
  breathe?: boolean
}) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[min(100%,320px)] aspect-[2/3]",
        breathe && styles.breathe,
        className,
      )}
    >
      {layers.hairBackId ? (
        <RecolorLayer
          src={creatorAssetPath("hair", layers.hairBackId)}
          alt=""
          tint={colors.hairHex}
          recolor
        />
      ) : null}
      <RecolorLayer
        src={creatorAssetPath("body", layers.bodyId)}
        alt="Hero body"
        tint={colors.skinHex}
        recolor
      />
      {layers.outfitId ? (
        <RecolorLayer
          src={creatorAssetPath("outfit", layers.outfitId)}
          alt="Outfit"
          tint="#ffffff"
          recolor={false}
        />
      ) : null}
      {layers.hairFrontId ? (
        <RecolorLayer
          src={creatorAssetPath("hair", layers.hairFrontId)}
          alt="Hair"
          tint={colors.hairHex}
          recolor
        />
      ) : null}
    </div>
  )
}