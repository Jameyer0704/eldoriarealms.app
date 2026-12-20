"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { recordLegalAcceptance } from "@/app/actions/auth-actions"

interface TermsReacceptDialogProps {
  open: boolean
  onResolved: () => void
}

export function TermsReacceptDialog({ open, onResolved }: TermsReacceptDialogProps) {
  const [busy, setBusy] = useState(false)

  const handleAgree = async () => {
    if (busy) return
    setBusy(true)
    try {
      await recordLegalAcceptance()
      onResolved()
    } finally {
      setBusy(false)
    }
  }

  const snoozeKey = "eldoria-terms-reaccept-snooze"

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) return
        try {
          sessionStorage.setItem(snoozeKey, "1")
        } catch {
          /* private mode */
        }
        onResolved()
      }}
    >
      <DialogContent
        className="panel-ornate border-0 sm:max-w-md max-h-[min(88dvh,640px)] overflow-y-auto"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="font-display">Updated legal terms</DialogTitle>
          <DialogDescription>
            We updated our policies. Please review the{" "}
            <Link href="/terms" className="text-primary underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-primary underline">
              Privacy Policy
            </Link>{" "}
            and confirm to keep playing.
          </DialogDescription>
        </DialogHeader>
        <Button
          type="button"
          className="min-h-11 w-full btn-ember border-0 font-display"
          onClick={handleAgree}
          disabled={busy}
        >
          {busy ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
          I agree
        </Button>
      </DialogContent>
    </Dialog>
  )
}