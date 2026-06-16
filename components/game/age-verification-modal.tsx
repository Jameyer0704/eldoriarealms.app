"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export interface AgeVerificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

/**
 * 18+ age-gate prompt shown before enabling Mature Mode. Built on the Radix
 * Dialog so focus is trapped while open and restored to the trigger on close
 * (the previous hand-rolled overlay did neither). This is only a client-side
 * UX gate; the server enforces the real age check via the account DOB.
 */
export function AgeVerificationModal({ open, onOpenChange, onConfirm }: AgeVerificationModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-primary font-display">Age Verification</DialogTitle>
          <DialogDescription>
            Enabling 18+ Mature Content Mode requires age verification.
          </DialogDescription>
        </DialogHeader>
        <p className="text-foreground font-medium text-sm">Are you 18 years of age or older?</p>
        <DialogFooter className="sm:justify-start gap-3">
          <Button onClick={onConfirm} className="flex-1">
            Yes, I am 18+
          </Button>
          <Button onClick={() => onOpenChange(false)} variant="outline" className="flex-1">
            Go Back
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
