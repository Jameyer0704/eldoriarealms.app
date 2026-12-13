"use client"

import { useState } from "react"
import { Bookmark } from "lucide-react"
import { toast } from "sonner"
import { toggleStoryBookmark } from "@/app/actions/bookmark-actions"
import { playSfx, unlockSfx } from "@/lib/audio/sfx"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import { cn } from "@/lib/utils"

export function StoryBookmarkButton({
  sessionId,
  eventId,
  saved,
  onBookmarksChange,
}: {
  sessionId: string
  eventId: string
  saved: boolean
  onBookmarksChange: (bookmarks: StoryBookmark[]) => void
}) {
  const { prefs } = useReaderPreferences()
  const [pending, setPending] = useState(false)

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Save bookmark"}
      disabled={pending}
      onClick={() => {
        if (pending) return
        setPending(true)
        void toggleStoryBookmark(sessionId, eventId)
          .then((result) => {
            if (!result.ok) {
              if (result.code === "FULL") toast.message("You can keep 25 pages. Remove one in Journal → Saved.")
              else if (result.code === "RATE") toast.message("Too many saves. Try again in a minute.")
              else if (result.code === "FORBIDDEN") toast.message("Only people in this adventure can save a page.")
              else if (result.code === "NOT_NARRATION") toast.message("Only story pages can be saved.")
              else toast.message("Could not save that page.")
              return
            }
            onBookmarksChange(result.bookmarks)
            if (result.saved) {
              toast.success("Saved")
              if (prefs.sfxEnabled) {
                unlockSfx()
                playSfx("bookmark", true)
              }
            } else {
              toast.success("Removed")
            }
          })
          .catch(() => {
            toast.message("Could not save that page.")
          })
          .finally(() => setPending(false))
      }}
      className={cn(
        "min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg shrink-0",
        saved ? "text-primary" : "text-muted-foreground",
      )}
    >
      <Bookmark className={cn("size-4", saved && "fill-current")} />
    </button>
  )
}