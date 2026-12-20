"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Loader2, Wand2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { portraitLookFingerprint } from "@/lib/client/portrait-look-key"
import { CartoonPaperDoll } from "@/components/character/cartoon-paper-doll"
import { creatorPreviewFromPortraitLook } from "@/lib/character-creator/portrait-look-preview"
import { creatorV1PortraitPlaceholderSrc } from "@/lib/character-creator/creator-v1-art"
import { resolveCreatorPreview } from "@/lib/character-creator/preview-manifest"
import type {
  AttireId,
  DistinguishingFeatureId,
  EyeShapeId,
  HairLengthId,
  HairStyleId,
  LineageId,
} from "@/lib/game/appearance"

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
  hairStyle?: HairStyleId
  hairLength?: HairLengthId
  eyeShape?: EyeShapeId
  lineage?: LineageId
  features?: DistinguishingFeatureId[]
  attire?: AttireId
  accessoryId?: string | null
}

interface CharacterPortraitPreviewProps {
  look: PortraitLook
  className?: string
  onPortraitUrl?: (url: string) => void
  lookKey?: string
}

export function CharacterPortraitPreview({
  look,
  className,
  onPortraitUrl,
  lookKey,
}: CharacterPortraitPreviewProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paintedKey, setPaintedKey] = useState<string | null>(null)
  const [generatedImageFailed, setGeneratedImageFailed] = useState(false)

  const fingerprint = useMemo(() => lookKey ?? portraitLookFingerprint(look), [look, lookKey])
  const portraitReady = Boolean(imageUrl && paintedKey === fingerprint)
  const livePreview = useMemo(() => {
    const input = creatorPreviewFromPortraitLook(look)
    return resolveCreatorPreview(input)
  }, [look])

  useEffect(() => {
    if (paintedKey && paintedKey !== fingerprint) {
      setImageUrl(null)
      setPaintedKey(null)
      setError(null)
      setGeneratedImageFailed(false)
    }
  }, [fingerprint, paintedKey])

  const generate = useCallback(async () => {
    if (portraitReady) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/generate-portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(look),
      })
      const data = (await res.json()) as {
        imageUrl?: string | null
        cached?: boolean
        fallback?: "silhouette" | null
        error?: string
      }
      if (data.fallback === "silhouette" || !data.imageUrl) {
        setError(data.error ?? "Portrait unavailable — you can still begin your adventure.")
        return
      }
      setImageUrl(data.imageUrl)
      setPaintedKey(fingerprint)
      onPortraitUrl?.(data.imageUrl)
    } catch {
      setError("Network error — try again")
    } finally {
      setLoading(false)
    }
  }, [fingerprint, look, onPortraitUrl, portraitReady])

  return (
    <div
      className={cn(
        "rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/[0.08] to-card/50 p-3 shadow-[inset_0_1px_0_oklch(1_0_0/0.06)]",
        className,
      )}
    >
      <div className="relative aspect-[3/4] max-h-72 w-full mx-auto rounded-xl overflow-hidden bg-muted/40 border border-primary/15">
        {loading || generatedImageFailed || error ? (
          <Image
            src={creatorV1PortraitPlaceholderSrc()}
            alt=""
            width={480}
            height={640}
            loading="lazy"
            className="h-full w-full object-cover object-top"
          />
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt="Your character"
            fill
            className="object-cover animate-in fade-in duration-500"
            unoptimized
            onError={() => {
              setGeneratedImageFailed(true)
              setImageUrl(null)
              setPaintedKey(null)
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            <CartoonPaperDoll
              layers={livePreview.layers}
              colors={livePreview.colors}
              breathe={false}
              className="h-full max-h-full w-auto"
            />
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
        className="w-full mt-3 min-h-11 text-base font-display"
        disabled={loading || portraitReady}
        onClick={() => void generate()}
      >
        {loading ? (
          <>
            <Loader2 className="size-4 mr-2 animate-spin" />
            Painting…
          </>
        ) : portraitReady ? (
          "Portrait ready"
        ) : (
          <>
            <Wand2 className="size-4 mr-2" />
            Paint optional oil portrait
          </>
        )}
      </Button>
    </div>
  )
}