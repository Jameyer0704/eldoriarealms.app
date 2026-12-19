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
}: {
  src: string
  hairHex: string
  alt?: string
  className?: string
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setDataUrl(null)
    void cachedHairRecolor(src, hairHex).then((url) => {
      if (!cancelled) setDataUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [hairHex, src])

  return (
    <div className={cn("absolute inset-0", className)}>
      {dataUrl ? (
        <Image
          src={dataUrl}
          alt={alt}
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain pointer-events-none"
          draggable={false}
          unoptimized
        />
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 768px) 90vw, 45vw"
          className="object-contain pointer-events-none opacity-40"
          draggable={false}
          unoptimized
        />
      )}
    </div>
  )
}