"use client"

import {
  creatorAssetPath,
  type CartoonCreatorColors,
  type CartoonCreatorLayers,
} from "@/lib/game/cartoon-creator"
import { creatorV1PortraitPlaceholderSrc } from "@/lib/character-creator/creator-v1-art"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useCallback, useState } from "react"
import styles from "./cartoon-paper-doll.module.css"
import { HairRecolorLayer } from "@/components/character/hair-recolor-layer"

function SkinRecolorLayer({
  src,
  alt,
  tint,
  className,
  onError,
  onLoad,
}: {
  src: string
  alt: string
  tint: string
  className?: string
  onError?: () => void
  onLoad?: () => void
}) {
  return (
    <div className={cn("absolute inset-0", className)} aria-hidden>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 90vw, 45vw"
        className="object-contain object-top pointer-events-none"
        draggable={false}
        unoptimized
        onError={onError}
        onLoad={onLoad}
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
          WebkitMaskPosition: "center top",
          maskPosition: "center top",
        }}
      />
    </div>
  )
}

function StaticLayer({
  src,
  alt,
  className,
  onError,
  onLoad,
}: {
  src: string
  alt: string
  className?: string
  onError?: () => void
  onLoad?: () => void
}) {
  return (
    <div className={cn("absolute inset-0", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 90vw, 45vw"
        className="object-contain object-top pointer-events-none"
        draggable={false}
        unoptimized
        onError={onError}
        onLoad={onLoad}
      />
    </div>
  )
}

export function CartoonPaperDoll({
  layers,
  colors,
  className,
  breathe = true,
  fit = "contain",
}: {
  layers: CartoonCreatorLayers
  colors: CartoonCreatorColors
  className?: string
  breathe?: boolean
  fit?: "contain" | "fill"
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const handleLayerError = useCallback(() => setFailed(true), [])
  const layerKey = [
    layers.bodyId,
    layers.hairBackId ?? "",
    layers.hairFrontId ?? "",
    layers.outfitId ?? "",
    layers.faceIds.join(","),
    layers.accessoryIds.join(","),
    colors.hairHex,
    colors.skinHex,
  ].join("|")
  const [seenLayerKey, setSeenLayerKey] = useState(layerKey)
  if (layerKey !== seenLayerKey) {
    setSeenLayerKey(layerKey)
    setFailed(false)
    setLoaded(false)
  }
  const frameClass =
    fit === "fill"
      ? "relative h-full w-full"
      : "relative mx-auto w-full max-w-[min(100%,320px)] aspect-[2/3]"

  if (failed) {
    return (
      <div className={cn(frameClass, className)}>
        <Image
          src={creatorV1PortraitPlaceholderSrc()}
          alt=""
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain object-top pointer-events-none"
          unoptimized
        />
      </div>
    )
  }

  return (
    <div className={cn(frameClass, breathe && styles.breathe, className)}>
      {!loaded ? (
        <Image
          src={creatorV1PortraitPlaceholderSrc()}
          alt=""
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain object-top pointer-events-none"
          unoptimized
        />
      ) : null}
      {layers.hairBackId ? (
        <HairRecolorLayer
          src={creatorAssetPath("hair", layers.hairBackId)}
          hairHex={colors.hairHex}
          onError={handleLayerError}
        />
      ) : null}
      <SkinRecolorLayer
        src={creatorAssetPath("body", layers.bodyId)}
        alt="Hero body"
        tint={colors.skinHex}
        onError={handleLayerError}
        onLoad={() => setLoaded(true)}
      />
      {layers.faceIds.map((faceId) => (
        <StaticLayer
          key={faceId}
          src={creatorAssetPath("body", faceId)}
          alt=""
          onError={handleLayerError}
        />
      ))}
      {layers.outfitId ? (
        <StaticLayer
          src={creatorAssetPath("outfit", layers.outfitId)}
          alt="Outfit"
          onError={handleLayerError}
        />
      ) : null}
      {layers.accessoryIds.map((accId) => (
        <StaticLayer
          key={accId}
          src={creatorAssetPath("accessory", accId)}
          alt=""
          onError={handleLayerError}
        />
      ))}
      {layers.hairFrontId ? (
        <HairRecolorLayer
          src={creatorAssetPath("hair", layers.hairFrontId)}
          hairHex={colors.hairHex}
          alt="Hair"
          onError={handleLayerError}
        />
      ) : null}
    </div>
  )
}
