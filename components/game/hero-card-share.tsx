"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  HERO_CARD_HEIGHT,
  HERO_CARD_PUBLIC_URL,
  HERO_CARD_WIDTH,
  heroCardShareText,
  heroCardSvg,
  type HeroCardData,
} from "@/lib/game/hero-card"

async function pngBlob(svg: string): Promise<Blob | null> {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error("decode"))
      img.src = url
    })
    const canvas = document.createElement("canvas")
    canvas.width = HERO_CARD_WIDTH
    canvas.height = HERO_CARD_HEIGHT
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.drawImage(image, 0, 0, HERO_CARD_WIDTH, HERO_CARD_HEIGHT)
    return await new Promise((resolve) => canvas.toBlob((next) => resolve(next), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function downloadPng(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = "eldoria-hero-card.png"
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function isAbortError(err: unknown): boolean {
  return !!err && typeof err === "object" && "name" in err && err.name === "AbortError"
}

export function HeroCardShare({ data }: { data: HeroCardData }) {
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-[44px] h-auto w-full min-w-0 text-base"
      disabled={busy}
      onClick={() => {
        if (busyRef.current) return
        busyRef.current = true
        setBusy(true)
        void (async () => {
          try {
            const blob = await pngBlob(heroCardSvg(data))
            if (!blob) {
              toast.message("Couldn't build the card")
              return
            }
            const file = new File([blob], "eldoria-hero-card.png", { type: "image/png" })
            if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
              try {
                await navigator.share({
                  files: [file],
                  title: "Eldoria",
                  text: heroCardShareText(data),
                  url: HERO_CARD_PUBLIC_URL,
                })
                return
              } catch (err) {
                if (isAbortError(err)) return
              }
            }
            downloadPng(blob)
            toast.success("Hero card saved")
          } catch {
            toast.message("Couldn't build the card")
          } finally {
            busyRef.current = false
            setBusy(false)
          }
        })()
      }}
    >
      Share Hero Card
    </Button>
  )
}