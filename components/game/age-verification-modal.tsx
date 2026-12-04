"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAdultStatus, setDateOfBirth } from "@/app/actions/auth-actions"

export interface AgeVerificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called only after the account is a signed-in adult of 21 or older. */
  onConfirm: () => void
}

/**
 * 21+ gate for mature mode. The yes/no button is not enough: the date of
 * birth is entered here (and on the Account page) and stored on the account.
 */
export function AgeVerificationModal({ open, onOpenChange, onConfirm }: AgeVerificationModalProps) {
  const [status, setStatus] = useState<{ signedIn: boolean; adult: boolean; dobSet: boolean } | null>(null)
  const [dob, setDob] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setError(null)
    setDob("")
    getAdultStatus()
      .then((next) => {
        if (!cancelled) setStatus(next)
      })
      .catch(() => {
        if (!cancelled) setStatus({ signedIn: false, adult: false, dobSet: false })
      })
    return () => {
      cancelled = true
    }
  }, [open])

  const enable = async () => {
    if (!status?.signedIn) return
    setBusy(true)
    setError(null)
    try {
      let adult = status.adult
      if (!status.dobSet) {
        if (!dob) {
          setError("Enter your date of birth.")
          return
        }
        const saved = await setDateOfBirth(dob)
        adult = saved.adult
        setStatus({ signedIn: true, dobSet: true, adult })
        if (!adult) {
          setError("Mature mode stays off. That date of birth is under 21.")
          return
        }
      } else if (!adult) {
        setError("Mature mode stays off. Your date of birth on file is under 21.")
        return
      }
      onConfirm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your date of birth")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-primary font-display">Age Verification</DialogTitle>
          <DialogDescription>
            Mature mode is off unless you turn it on. It writes you as the protagonist of an
            explicit romance. Every character in those scenes is a consenting adult aged 21 or
            older. The story will not include minors, or sex that is not consensual.
          </DialogDescription>
        </DialogHeader>

        {status == null ? (
          <p className="text-sm text-muted-foreground">Checking your account…</p>
        ) : !status.signedIn ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground">
              Sign in, then enter your date of birth. A guest cannot turn mature mode on.
            </p>
            <Button asChild className="w-full">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/signup">Create an account</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {status.dobSet ? (
              <p className="text-sm text-foreground">
                {status.adult
                  ? "Your date of birth is on file and you are 21 or older."
                  : "Your date of birth is on file. It is under 21, so mature mode stays off."}
              </p>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="mature-dob">Date of birth</Label>
                <Input
                  id="mature-dob"
                  type="date"
                  required
                  value={dob}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => setDob(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Saved once on your account. You can also set it on the Account page.
                </p>
              </div>
            )}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button
              onClick={() => void enable()}
              disabled={busy || (!status.adult && status.dobSet)}
              className="w-full"
            >
              {busy ? "Saving…" : status.dobSet ? "Turn on mature mode" : "Save date of birth and continue"}
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} variant="outline" className="w-full">
            Go Back
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
