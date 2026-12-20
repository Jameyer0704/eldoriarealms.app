"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  getShareMomentStatus,
  publishShareMoment,
  revokeShareMoment,
  type ShareActionError,
  type ShareMomentLink,
} from "@/components/share/share-actions"

function isAbortError(err: unknown): boolean {
  return !!err && typeof err === "object" && "name" in err && err.name === "AbortError"
}

function errorMessage(code: ShareActionError): string {
  if (code === "MATURE" || code === "UNSAFE") return "This moment stays private."
  if (code === "RATE") return "Please wait a moment and try again."
  if (code === "UNAVAILABLE") return "Sharing is not available yet."
  if (code === "FORBIDDEN" || code === "NOT_FOUND") return "This moment cannot be shared."
  return "Couldn't share this moment."
}

async function shareOrCopy(link: ShareMomentLink): Promise<"shared" | "copied" | "shown"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "Eldoria Realms",
        text: "A moment from my Eldoria story",
        url: link.url,
      })
      return "shared"
    } catch (err) {
      if (isAbortError(err)) return "shown"
    }
  }
  try {
    await navigator.clipboard.writeText(link.url)
    return "copied"
  } catch {
    return "shown"
  }
}

export function ShareMomentButton({ sessionId, turnId }: { sessionId: string; turnId: string }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState<ShareMomentLink | null>(null)

  async function beginShare() {
    if (busy) return
    setBusy(true)
    try {
      const status = await getShareMomentStatus(sessionId, turnId)
      if (!status.ok) {
        toast.message(errorMessage(status.code))
        return
      }
      if (status.link) {
        setLink(status.link)
        const result = await shareOrCopy(status.link)
        if (result === "copied") toast.success("Link copied")
        return
      }
      setConfirming(true)
    } finally {
      setBusy(false)
    }
  }

  async function confirmPublish() {
    if (busy) return
    setBusy(true)
    try {
      const published = await publishShareMoment(sessionId, turnId)
      if (!published.ok) {
        toast.message(errorMessage(published.code))
        setConfirming(false)
        return
      }
      setLink(published.link)
      setConfirming(false)
      const result = await shareOrCopy(published.link)
      if (result === "copied") toast.success("Link copied")
      if (result === "shown") toast.message(published.link.url)
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      toast.success("Link copied")
    } catch {
      toast.message(link.url)
    }
  }

  async function revoke() {
    if (!link || busy) return
    setBusy(true)
    try {
      const result = await revokeShareMoment(sessionId, link.id)
      if (!result.ok) {
        toast.message(errorMessage(result.code))
        return
      }
      setLink(null)
      toast.success("This moment is private again")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        aria-label="Share this moment"
        className="inline-flex min-h-11 items-center rounded-md border border-primary/30 bg-primary/5 px-3 text-base text-foreground"
        onClick={() => void beginShare()}
      >
        Share this moment
      </button>
      {confirming ? (
        <div className="rounded-md border border-border bg-card/60 p-3">
          <p className="text-base text-foreground">This makes this moment public</p>
          <p className="mt-1 text-base text-muted-foreground">
            Anyone with the link can read this scene card. You can revoke it later.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              className="inline-flex min-h-11 items-center rounded-md border border-primary/30 bg-primary px-3 text-base text-primary-foreground"
              onClick={() => void confirmPublish()}
            >
              Make public
            </button>
            <button
              type="button"
              disabled={busy}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {link ? (
        <div className="flex min-w-0 flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
            onClick={() => void copyLink()}
          >
            Copy link
          </button>
          <button
            type="button"
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
            onClick={() => void revoke()}
          >
            Revoke
          </button>
        </div>
      ) : null}
    </div>
  )
}
