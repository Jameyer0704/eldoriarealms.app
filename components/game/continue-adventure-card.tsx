"use client"

import { placeLabel } from "@/lib/game/place-label"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { ContinueAdventureView } from "@/lib/game/continue-adventure"
import { signupRedirect } from "@/lib/auth-return-path"

export function ContinueAdventureCard({
  view,
  signedIn,
}: {
  view: ContinueAdventureView
  signedIn: boolean
}) {
  const router = useRouter()
  const initial = view.characterName.trim().charAt(0).toUpperCase() || "?"

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-2xl border border-border p-4 space-y-3">
      <div className="flex gap-3 min-w-0 items-center">
        <div className="relative size-12 overflow-hidden rounded-full shrink-0">
          {view.portraitUrl ? (
            <Image
              src={view.portraitUrl}
              alt={view.characterName}
              fill
              sizes="48px"
              loading="lazy"
              unoptimized
              className="object-cover object-top"
            />
          ) : view.portraitAssetKey ? (
            <CachedArtImage
              assetKey={view.portraitAssetKey}
              alt={view.characterName}
              fill
              sizes="48px"
              framing="face"
              className="object-cover object-top"
            />
          ) : (
            <div
              className="flex size-full items-center justify-center bg-primary/15 text-sm font-medium text-primary"
              aria-hidden
            >
              {initial}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate font-medium font-display">{view.characterName}</p>
          <p className="truncate text-xs text-muted-foreground">{view.sessionName}</p>
          <p className="truncate text-sm">
            {placeLabel(view.location)}
            {view.questTitle ? ` · ${view.questTitle}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {view.turnCount} turns
            {view.streak > 0 ? (
              <Badge variant="secondary" className="ml-1.5 h-5 align-middle text-[10px]">
                Day {view.streak}
              </Badge>
            ) : null}
          </p>
        </div>
      </div>
      {view.returnLine ? (
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">{view.returnLine}</p>
      ) : null}
      <Button
        type="button"
        className="min-h-12 w-full text-base"
        onClick={() =>
          router.push(signedIn ? `/game/${view.sessionId}` : signupRedirect(`/game/${view.sessionId}`))
        }
      >
        Continue this tale
      </Button>
    </div>
  )
}
