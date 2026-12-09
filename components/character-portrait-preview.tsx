"use client"

import { useState, useCallback } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Loader2, Wand2, User } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PortraitLook {
  gender?: "woman" | "man" | "nonbinary"
  archetypeTitle?: string
  characterClass?: string
  characterRace?: string
  hair?: string
  eyes?: string
  skinTone?: string
  style?: string
  palette?: string
  name?: string
}

interface CharacterPortraitPreviewProps {
  look: PortraitLook
  className?: string
  onPortraitUrl?: (url: string) => void
}

export function CharacterPortraitPreview({ look, className, onPortraitUrl }: CharacterPortraitPreviewProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/generate-portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(look),
      })
      const data = (await res.json()) as { imageUrl?: string; error?: string }
      if (!res.ok || !data.imageUrl) {
        setError(data.error || "Portrait unavailable")
        return
      }
      setImageUrl(data.imageUrl)
      onPortraitUrl?.(data.imageUrl)
    } catch {
      setError("Network error — try again")
    } finally {
      setLoading(false)
    }
  }, [look, onPortraitUrl])

  return (
    <div
      className={cn(
        "rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/[0.08] to-card/50 p-3 shadow-[inset_0_1px_0_oklch(1_0_0/0.06)]",
        className,
      )}
    >
      <div className="relative aspect-[3/4] max-h-72 w-full mx-auto rounded-xl overflow-hidden bg-muted/40 border border-primary/15">
        {imageUrl ? (
          <Image src={imageUrl} alt="Your heroine portrait" fill className="object-cover animate-in fade-in duration-500" unoptimized />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground px-4 text-center">
            <User className="size-10 text-primary/40" />
            <p className="text-xs leading-relaxed">Tap below when your look feels right — we&apos;ll paint your portrait once.</p>
          </div>
        )}
        {loading && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center backdrop-blur-[2px]">
            <Loader2 className="size-8 animate-spin text-primary" />
          </div>
        )}
      </div>
      {error && <p className="text-xs text-destructive text-center mt-2">{error}</p>}
      <Button
        type="button"
        variant="secondary"
        className="w-full mt-3 min-h-10 font-display"
        disabled={loading}
        onClick={() => void generate()}
      >
        {loading ? (
          <>
            <Loader2 className="size-4 mr-2 animate-spin" />
            Painting…
          </>
        ) : (
          <>
            <Wand2 className="size-4 mr-2" />
            Preview portrait
          </>
        )}
      </Button>
    </div>
  )
}