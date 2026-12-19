"use client"

import {
  creatorAssetPath,
  type CartoonCreatorColors,
  type CartoonCreatorLayers,
} from "@/lib/game/cartoon-creator"
import { cn } from "@/lib/utils"
import Image from "next/image"
import styles from "./cartoon-paper-doll.module.css"
import { HairRecolorLayer } from "@/components/character/hair-recolor-layer"

function SkinRecolorLayer({
  src,
  alt,
  tint,
  className,
}: {
  src: string
  alt: string
  tint: string
  className?: string
}) {
  return (
    <div className={cn("absolute inset-0", className)} aria-hidden>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 90vw, 45vw"
        className="object-contain pointer-events-none"
        draggable={false}
        unoptimized
      />
      <div
        className="absolute inset-0 mix-blend-multiply opacity-88"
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

function StaticLayer({ src, alt, className }: { src: string; alt: string; className?: string }) {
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
        <HairRecolorLayer
          src={creatorAssetPath("hair", layers.hairBackId)}
          hairHex={colors.hairHex}
        />
      ) : null}
      <SkinRecolorLayer
        src={creatorAssetPath("body", layers.bodyId)}
        alt="Hero body"
        tint={colors.skinHex}
      />
      {layers.outfitId ? (
        <StaticLayer src={creatorAssetPath("outfit", layers.outfitId)} alt="Outfit" />
      ) : null}
      {layers.accessoryIds.map((accId) => (
        <StaticLayer key={accId} src={creatorAssetPath("accessory", accId)} alt="" />
      ))}
      {layers.hairFrontId ? (
        <HairRecolorLayer
          src={creatorAssetPath("hair", layers.hairFrontId)}
          hairHex={colors.hairHex}
          alt="Hair"
        />
      ) : null}
    </div>
  )
}