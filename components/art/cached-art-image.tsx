"use client"

import Image from "next/image"
import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"

interface CachedArtImageProps {
  assetKey: string
  alt: string
  className?: string
  fill?: boolean
  /** Cache-bust token for art that was replaced in place (responses are immutable). */
  version?: string
  width?: number
  height?: number
  priority?: boolean
  fallbackSrc?: string
  /** CSS object-position, e.g. `50% 22%` — keeps hero/subject in frame on crop. */
  objectPosition?: string
  sizes?: string
}

function artApiPath(assetKey: string, version?: string): string {
  const base = `/api/art/${encodeURIComponent(assetKey)}`
  return version ? `${base}?v=${encodeURIComponent(version)}` : base
}

export function CachedArtImage({
  assetKey,
  alt,
  className,
  fill,
  width,
  height,
  priority,
  fallbackSrc = "/images/hero-banner.png",
  objectPosition,
  sizes,
  version,
}: CachedArtImageProps) {
  const primarySrc = useMemo(() => artApiPath(assetKey, version), [assetKey, version])
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <Image
      src={failed ? fallbackSrc : primarySrc}
      alt={alt}
      className={cn(
        "transition-opacity duration-700 ease-out",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
      style={objectPosition ? { objectPosition } : undefined}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      sizes={sizes}
      priority={priority}
      unoptimized
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (!failed) {
          setFailed(true)
          setLoaded(false)
        }
      }}
    />
  )
}