"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { getMyPlayerInvite } from "@/app/actions/growth-actions"
import { getKeepsakeShareTarget } from "@/app/actions/keepsake-actions"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import { QUOTE_PRIVATE_NOTE, quoteShareState, quoteShareText } from "@/lib/game/quote-share"

export function QuoteShareCard({
  bookmark,
  open,
  onOpenChange,
}: {
  bookmark: StoryBookmark | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [url, setUrl] = useState("")
  const [busy, setBusy] = useState(false)

  const visibility =
    bookmark &&
    quoteShareState({ contentMode: bookmark.contentMode, excerpt: bookmark.excerpt })

  useEffect(() => {
    if (!open || !bookmark || visibility !== "public") {
      setUrl("")
      return
    }
    let cancelled = false
    void (async () => {
      const invite = await getMyPlayerInvite()
      if (cancelled) return
      if (invite?.code) {
        setUrl(`${window.location.origin}/invite/${invite.code}`)
        return
      }
      const target = await getKeepsakeShareTarget()
      if (!cancelled) setUrl(target.url)
    })()
    return () => {
      cancelled = true
    }
  }, [open, bookmark, visibility])

  async function copyShare() {
    if (!bookmark || !url) return
    const text = quoteShareText({ excerpt: bookmark.excerpt, scene: bookmark.scene, url })
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Copied")
    } catch {
      toast.message(url)
    }
  }

  async function share() {
    if (!bookmark || !url) return
    const text = quoteShareText({ excerpt: bookmark.excerpt, scene: bookmark.scene, url })
    setBusy(true)
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Eldoria", text, url })
        return
      }
      await copyShare()
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return
      await copyShare()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle>A page from your adventure</SheetTitle>
          {bookmark ? (
            <SheetDescription className="text-base break-words text-left">
              {bookmark.excerpt}
            </SheetDescription>
          ) : null}
        </SheetHeader>
        {bookmark && bookmark.scene.trim() ? (
          <p className="text-xs text-muted-foreground break-words mt-2">{bookmark.scene}</p>
        ) : null}
        <p className="font-display text-primary mt-4">Eldoria</p>

        {visibility === "private" ? (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-muted-foreground break-words">{QUOTE_PRIVATE_NOTE}</p>
            <Button type="button" className="min-h-11 w-full" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={!url}
              onClick={() => void copyShare()}
            >
              Copy
            </Button>
            <Button
              type="button"
              className="min-h-11"
              disabled={busy || !url}
              onClick={() => void share()}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Share"}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}