"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getMyPlayerInvite } from "@/app/actions/growth-actions"
import { INVITE_CARD_BODY, INVITE_CARD_TITLE, INVITE_SHARE_TEXT } from "@/lib/growth/player-referral-math"

export function InviteFriendCard({ variant }: { variant: "account" | "compact" }) {
  const [code, setCode] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(variant === "account")
  const [url, setUrl] = useState("")
  const [copyLabel, setCopyLabel] = useState("Copy link")

  useEffect(() => {
    let cancelled = false
    void getMyPlayerInvite().then((result) => {
      if (cancelled) return
      if (!result) {
        setCode(null)
        return
      }
      setCode(result.code)
      setUrl(`${window.location.origin}/invite/${result.code}`)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!code) return null

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url)
      setCopyLabel("Copied")
      window.setTimeout(() => setCopyLabel("Copy link"), 2000)
    } catch {
      /* clipboard blocked */
    }
  }

  async function shareUrl() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Eldoria", text: INVITE_SHARE_TEXT, url })
        return
      } catch {
        /* fall through to copy */
      }
    }
    await copyUrl()
  }

  const details = (
    <div className="space-y-2">
      <p className="text-sm font-medium">{INVITE_CARD_TITLE}</p>
      <p className="text-xs text-muted-foreground break-words">{INVITE_CARD_BODY}</p>
      <Input readOnly value={url} className="min-h-11 w-full min-w-0 text-base" aria-label="Invite link" />
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="min-h-11" onClick={() => void copyUrl()}>
          {copyLabel}
        </Button>
        <Button type="button" className="min-h-11" onClick={() => void shareUrl()}>
          Share
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-xl border border-primary/20 p-3 space-y-2">
      {variant === "compact" && !expanded ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full text-left text-sm"
          onClick={() => setExpanded(true)}
        >
          {INVITE_CARD_TITLE}
        </Button>
      ) : (
        details
      )}
    </div>
  )
}