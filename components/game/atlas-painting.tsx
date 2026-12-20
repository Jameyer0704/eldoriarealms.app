"use client"

import Image from "next/image"
import { useState } from "react"
import { atlasPainting } from "@/lib/game/world-canvas"

/** Used for the world view, animated crossings and saves without a local map. */
export function AtlasPainting({ className }: { className: string }) {
  const [fallback, setFallback] = useState(false)
  return (
    <picture className="absolute inset-0 rounded-[inherit]">
      {!fallback && <source media="(max-width: 767px)" srcSet={`/images/regions/${atlasPainting.mobileFile}`} />}
      <Image
        alt=""
        src={fallback ? "/images/world-map.png" : atlasPainting.src}
        fill
        loading="lazy"
        unoptimized={!fallback}
        sizes="(min-width: 1000px) 70vw, 100vw"
        className={className}
        onError={fallback ? undefined : () => setFallback(true)}
      />
    </picture>
  )
}
