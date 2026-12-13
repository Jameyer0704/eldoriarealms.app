"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Share2, Loader2 } from "lucide-react"
import { getKeepsakeShareTarget } from "@/app/actions/keepsake-actions"
import { keepsakeShareText } from "@/lib/game/keepsake-card"
import { toast } from "sonner"

export function ShareKeepsakeButton({
  quote,
  chapterTitle,
  characterName,
  title,
}: {
  quote: string
  chapterTitle: string
  characterName: string | null
  title: string
}) {
  const [busy, setBusy] = useState(false)

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-11 gap-1.5"
      disabled={busy || !quote.trim()}
      onClick={async () => {
        setBusy(true)
        try {
          const target = await getKeepsakeShareTarget()
          const text = keepsakeShareText({
            quote,
            characterName,
            chapterTitle,
            url: target.url,
          })

          const canvas = document.createElement("canvas")
          canvas.width = 1200
          canvas.height = 630
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.fillStyle = "#0d0d14"
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.fillStyle = "#e4c27a"
            ctx.font = "bold 64px serif"
            ctx.fillText("ELDORIA", 72, 120)
            ctx.fillStyle = "#f4efe4"
            ctx.font = "32px serif"
            const words = quote.split(/\s+/)
            let line = ""
            let y = 220
            for (const word of words) {
              const test = line ? `${line} ${word}` : word
              if (ctx.measureText(test).width > 1000 && line) {
                ctx.fillText(line, 72, y)
                line = word
                y += 44
              } else {
                line = test
              }
              if (y > 480) break
            }
            if (line && y <= 480) ctx.fillText(line, 72, y)
            ctx.fillStyle = "#c8b89a"
            ctx.font = "24px sans-serif"
            ctx.fillText(target.url, 72, 560)
          }

          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/png"),
          )

          if (
            blob &&
            typeof navigator.share === "function" &&
            navigator.canShare?.({ files: [new File([blob], `${title}.png`, { type: "image/png" })] })
          ) {
            try {
              const file = new File([blob], `${title}.png`, { type: "image/png" })
              await navigator.share({ files: [file], title: "Eldoria", text, url: target.url })
              return
            } catch (err) {
              if (err instanceof Error && err.name === "AbortError") return
            }
          }

          try {
            await navigator.clipboard.writeText(text)
            toast.success("Link copied")
          } catch {
            toast.message(target.url)
          }
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Share2 className="size-3.5" />}
      Share this moment
    </Button>
  )
}