"use client"

import { cachedHairRecolor } from "@/lib/game/hair-recolor"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useEffect, useState } from "react"

export function HairRecolorLayer({
  src,
  hairHex,
  alt = "",
  className,
  onError,
}: {
  src: string
  hairHex: string
  alt?: string
  className?: string
  onError?: () => void
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setDataUrl(null)
    void cachedHairRecolor(src, hairHex)
      .then((url) => {
        if (!cancelled) setDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) onError?.()
      })
    return () => {
      cancelled = true
    }
  }, [hairHex, onError, src])

  return (
    <div className={cn("absolute inset-0", className)}>
      {dataUrl ? (
        <Image
          src={dataUrl}
          alt={alt}
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain object-top pointer-events-none"
          draggable={false}
          unoptimized
          onError={onError}
        />
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain object-top pointer-events-none opacity-40"
          draggable={false}
          unoptimized
          onError={onError}
        />
      )}
    </div>
  )
}