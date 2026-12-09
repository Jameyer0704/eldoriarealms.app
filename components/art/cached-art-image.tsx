"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface CachedArtImageProps {
  assetKey: string
  alt: string
  className?: string
  fill?: boolean
  width?: number
  height?: number
  priority?: boolean
  fallbackSrc?: string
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
}: CachedArtImageProps) {
  const [src, setSrc] = useState<string>(fallbackSrc)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch(`/api/art/${encodeURIComponent(assetKey)}`)
        if (!res.ok) return
        const data = (await res.json()) as { url?: string }
        if (!cancelled && data.url) setSrc(data.url)
      } catch {
        // keep fallback
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [assetKey])

  return (
  <Image
      src={src}
      alt={alt}
      className={cn(
        "transition-opacity duration-700 ease-out",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      priority={priority}
      onLoad={() => setLoaded(true)}
      unoptimized={src.startsWith("data:") || src.includes("blob.vercel-storage")}
    />
  )
}