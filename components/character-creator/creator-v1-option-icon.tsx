"use client"

import Image from "next/image"
import { useState } from "react"
import { cn } from "@/lib/utils"

export function CreatorV1OptionIcon({
  src,
  alt,
  size = 32,
  className,
}: {
  src: string
  alt: string
  size?: number
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={cn("object-contain", className)}
      onError={() => setFailed(true)}
    />
  )
}