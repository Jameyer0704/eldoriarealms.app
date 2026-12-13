"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  STORY_MOMENT_FILE,
  STORY_MOMENT_HEIGHT,
  STORY_MOMENT_PUBLIC_URL,
  STORY_MOMENT_WIDTH,
  buildStoryMomentCard,
  storyMomentShareText,
  storyMomentSvg,
  type StoryMomentInput,
} from "@/lib/game/story-moment-card"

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
    canvas.width = STORY_MOMENT_WIDTH
    canvas.height = STORY_MOMENT_HEIGHT
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.drawImage(image, 0, 0, STORY_MOMENT_WIDTH, STORY_MOMENT_HEIGHT)
    return await new Promise((resolve) => canvas.toBlob((next) => resolve(next), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function downloadPng(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = STORY_MOMENT_FILE
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function isAbortError(err: unknown): boolean {
  return !!err && typeof err === "object" && "name" in err && err.name === "AbortError"
}

export function StoryMomentShare({ input }: { input: StoryMomentInput }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [previewUrl, setPreviewUrl] = useState("")

  const card = useMemo(() => buildStoryMomentCard(input), [
    input.excerpt,
    input.campaignTitle,
    input.heroName,
    input.worldName,
    input.reactionLabel,
    input.turnNumber,
    input.isMatureSession,
  ])

  useEffect(() => {
    if (!open || !card || input.isMatureSession) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return ""
      })
      return
    }
    const svg = storyMomentSvg(input)
    if (!svg) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return ""
      })
      return
    }
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }))
    setPreviewUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev)
      return url
    })
    return () => URL.revokeObjectURL(url)
    // Preview bytes depend on the memoized card, not a fresh input object each parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, card, input.isMatureSession])

  if (input.isMatureSession || !card) return null

  const shareOrDownload = async (mode: "share" | "download") => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const svg = storyMomentSvg(input)
      if (!svg) {
        toast.message("Couldn't build the card")
        return
      }
      const blob = await pngBlob(svg)
      if (!blob) {
        toast.message("Couldn't build the card")
        return
      }
      if (mode === "share" && typeof navigator.share === "function") {
        const file = new File([blob], STORY_MOMENT_FILE, { type: "image/png" })
        if (navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: "Eldoria",
              text: storyMomentShareText(card),
              url: STORY_MOMENT_PUBLIC_URL,
            })
            return
          } catch (err) {
            if (isAbortError(err)) return
          }
        }
      }
      downloadPng(blob)
      toast.success("Story card saved")
    } catch {
      toast.message("Couldn't build the card")
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Share this moment"
        className="inline-flex min-h-11 items-center rounded-md border border-primary/30 bg-primary/5 px-3 text-base text-foreground"
        onClick={() => setOpen(true)}
      >
        Share
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[100dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>A moment from the tale</SheetTitle>
            <SheetDescription className="text-base break-words text-left">
              Save a picture of this page.
            </SheetDescription>
          </SheetHeader>
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local SVG preview blob
            <img alt="Story moment preview" src={previewUrl} className="mt-4 w-full h-auto max-w-full" />
          ) : null}
          <div className="mt-6 grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={busy}
              className="min-h-11 w-full text-base rounded-md border border-primary/30 bg-primary text-primary-foreground"
              onClick={() => void shareOrDownload("share")}
            >
              Share
            </button>
            <button
              type="button"
              disabled={busy}
              className="min-h-11 w-full text-base rounded-md border border-border"
              onClick={() => void shareOrDownload("download")}
            >
              Download PNG
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}