"use client"

import Image from "next/image"
import type { ReactNode } from "react"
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
  /** Shown instead of fallbackSrc when the art API fails. */
  placeholder?: ReactNode
  /** CSS object-position, e.g. `50% 22%` — keeps hero/subject in frame on crop. */
  objectPosition?: string
  sizes?: string
  framing?: "face" | "scene"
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
  fallbackSrc = "/images/hero-mobile-9x16.jpg",
  objectPosition,
  sizes,
  version,
  framing = "scene",
  placeholder,
}: CachedArtImageProps) {
  const primarySrc = useMemo(() => artApiPath(assetKey, version), [assetKey, version])
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const resolvedObjectPosition =
    objectPosition ?? (framing === "face" ? "50% 18%" : undefined)
  const framingClass = framing === "face" ? "object-cover object-top" : undefined

  // Non-LCP art uses loading="lazy"; hero scene header passes priority instead.
  const wrapperClass = fill ? "absolute inset-0" : "relative"
  const wrapperStyle =
    !fill && width && height ? { width, height } : !fill ? undefined : undefined

  if (failed && placeholder) {
    return (
      <div className={cn(wrapperClass, "overflow-hidden", className)} style={wrapperStyle}>
        {placeholder}
      </div>
    )
  }

  return (
    <div className={wrapperClass} style={wrapperStyle}>
      {!loaded && !failed && (
        <div
          className="absolute inset-0 animate-pulse bg-[oklch(0.2_0.014_55)]"
          aria-hidden
        />
      )}
      <Image
        src={failed ? fallbackSrc : primarySrc}
        alt={alt}
        className={cn(
          "transition-opacity duration-700 ease-out",
          loaded ? "opacity-100" : "opacity-0",
          framingClass,
          className,
        )}
        style={resolvedObjectPosition ? { objectPosition: resolvedObjectPosition } : undefined}
        fill={fill}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        sizes={sizes}
        {...(priority ? { priority: true } : { loading: "lazy" as const })}
        unoptimized
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!failed) {
            setFailed(true)
            setLoaded(false)
          }
        }}
      />
    </div>
  )
}