"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import { Sparkles, ImageIcon, RefreshCw, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SceneImageProps {
  narration: string
  location?: string
  characterClass?: string
  characterLook?: string
  /** If provided, auto-generates the image on mount */
  autoGenerate?: boolean
  className?: string
}

export function SceneImage({
  narration,
  location,
  characterClass,
  characterLook,
  autoGenerate = false,
  className,
}: SceneImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imagePrompt, setImagePrompt] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [planRequired, setPlanRequired] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [hasTriggered, setHasTriggered] = useState(false)

  const generateImage = useCallback(async () => {
    if (isGenerating) return
    setIsGenerating(true)
    setError(null)
    setPlanRequired(false)

    try {
      const res = await fetch("/api/generate-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ narration, location, characterClass, characterLook }),
      })

      const data = await res.json()

      if (!res.ok || data.error) {
        setPlanRequired(data.code === "PLAN_REQUIRED")
        setError(data.error || "Failed to generate image")
        return
      }

      setImageUrl(data.imageUrl)
      setImagePrompt(data.prompt)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate scene image")
    } finally {
      setIsGenerating(false)
    }
  }, [isGenerating, narration, location, characterClass, characterLook])

  useEffect(() => {
    if (autoGenerate && !hasTriggered && narration.length > 60) {
      setHasTriggered(true)
      generateImage()
    }
  }, [autoGenerate, narration, hasTriggered, generateImage])

  if (!imageUrl && !isGenerating) {
    return (
      <div className="space-y-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={generateImage}
          className="h-8 text-xs text-muted-foreground gap-1.5 hover:text-primary"
          disabled={isGenerating}
        >
          <ImageIcon className="size-3.5" />
          Generate Scene Art
        </Button>
        {error && (
          <p className="text-xs text-destructive">
            {error}
            {planRequired && (
              <>
                {" "}
                <a href="/pricing" className="underline">
                  See plans
                </a>
              </>
            )}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={cn("rounded-xl overflow-hidden border border-border", className)}>
      {/* Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-3 py-2 bg-muted/50 hover:bg-muted/70 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          {isGenerating ? (
            <Sparkles className="size-3.5 text-primary animate-spin" />
          ) : (
            <ImageIcon className="size-3.5 text-primary" />
          )}
          <span className="text-xs font-medium text-foreground">
            {isGenerating ? "Generating scene art..." : "Scene Illustration"}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {imageUrl && !isGenerating && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                generateImage()
              }}
              className="size-6 p-0 hover:text-primary"
              title="Regenerate"
            >
              <RefreshCw className="size-3" />
            </Button>
          )}
          {collapsed ? (
            <ChevronDown className="size-3.5 text-muted-foreground" />
          ) : (
            <ChevronUp className="size-3.5 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Content */}
      {!collapsed && (
        <>
          {isGenerating && (
            <div className="game-media-frame bg-muted/30 flex flex-col items-center justify-center gap-3 aspect-video">
              <div className="relative">
                <div className="size-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                <Sparkles className="absolute inset-0 m-auto size-5 text-primary/60" />
              </div>
              <p className="text-xs text-muted-foreground text-center px-4">
                Painting your scene...
              </p>
            </div>
          )}

          {imageUrl && !isGenerating && (
            <div className="game-media-frame">
              <Image
                src={imageUrl}
                alt="Generated D&D scene illustration"
                fill
                sizes="(max-width: 375px) 100vw, 480px"
                className="object-cover"
                unoptimized
              />
              {imagePrompt && (
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-3 py-2">
                  <p className="text-[10px] text-white/70 line-clamp-2">{imagePrompt}</p>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 text-xs text-destructive text-center bg-destructive/5">
              {error}
              <Button
                variant="ghost"
                size="sm"
                onClick={generateImage}
                className="ml-2 h-6 text-xs"
              >
                Retry
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
