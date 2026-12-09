"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Loader2 } from "lucide-react"
import { captureKeepsake } from "@/app/actions/keepsake-actions"
import { toast } from "sonner"
export function CaptureKeepsakeButton({
  sessionId,
  title,
  caption,
  sceneKey,
  imageUrl,
  onQuotaBlocked,
}: {
  sessionId: string
  title: string
  caption?: string
  sceneKey?: string
  imageUrl: string
  onQuotaBlocked?: () => void
}) {
  const [busy, setBusy] = useState(false)

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-9 gap-1.5"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const res = await captureKeepsake(sessionId, { title, caption, sceneKey, imageUrl })
          if (!res.ok && res.code === "QUOTA") {
            toast.message(res.message)
            onQuotaBlocked?.()
            return
          }
          if (!res.ok) {
            toast.error(res.message)
            return
          }
          toast.success("Moment saved to your keepsakes")
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
      Capture this moment
    </Button>
  )
}