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
 * 21+ confirmation shown before enabling Mature Mode. The server still checks
 * the account's attested date of birth; this dialog is the opt-in, not the proof.
 */
export function AgeVerificationModal({ open, onOpenChange, onConfirm }: AgeVerificationModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-primary font-display">Age Verification</DialogTitle>
          <DialogDescription>
            Mature mode turns narration into an explicit romance, with you as the protagonist.
            Every character in those scenes is a consenting adult aged 21 or older. The story
            will not include minors, or sex that is not consensual.
          </DialogDescription>
        </DialogHeader>
        <p className="text-foreground font-medium text-sm">Are you 21 or older?</p>
        <DialogFooter className="sm:justify-start gap-3">
          <Button onClick={onConfirm} className="flex-1">
            Yes, I am 21 or older
          </Button>
          <Button onClick={() => onOpenChange(false)} variant="outline" className="flex-1">
            Go Back
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
