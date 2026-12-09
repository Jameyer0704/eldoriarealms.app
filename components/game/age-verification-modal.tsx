"use client"

import { useCallback, useEffect, useState } from "react"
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
import {
  ADULT_STATUS_CLIENT_TIMEOUT_MS,
  type AdultGateStatus,
} from "@/lib/auth/adult-status"

export interface AgeVerificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called only after the account is a signed-in adult of 18 or older. */
  onConfirm: () => void
}

const ADULT_VERIFIED_KEY = "eldoria_adult_verified"

type ViewState =
  | { phase: "loading" }
  | ({ phase: "ready" } & AdultGateStatus)

async function fetchAdultStatusWithTimeout(): Promise<AdultGateStatus> {
  const timeout = new Promise<AdultGateStatus>((resolve) => {
    setTimeout(
      () =>
        resolve({
          kind: "error",
          message: "Checking your account took too long. Try again.",
        }),
      ADULT_STATUS_CLIENT_TIMEOUT_MS,
    )
  })
  const viaRoute = fetch("/api/adult-status", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? (r.json() as Promise<AdultGateStatus>) : getAdultStatus()))
    .catch(() => getAdultStatus())
  return Promise.race([viaRoute, timeout])
}

/**
 * 18+ gate for mature mode. The yes/no button is not enough: the date of
 * birth is entered here (and on the Account page) and stored on the account.
 */
export function AgeVerificationModal({ open, onOpenChange, onConfirm }: AgeVerificationModalProps) {
  const [view, setView] = useState<ViewState>({ phase: "loading" })
  const [dob, setDob] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmVerified = useCallback(() => {
    try {
      window.localStorage.setItem(ADULT_VERIFIED_KEY, "1")
    } catch {}
    onConfirm()
    onOpenChange(false)
  }, [onConfirm, onOpenChange])

  const loadStatus = useCallback(async () => {
    setView({ phase: "loading" })
    setError(null)
    const result = await fetchAdultStatusWithTimeout()
    if (result.kind === "verified_adult") {
      // One-time check: a verified account never sees this dialog again.
      confirmVerified()
      return
    }
    setView({ phase: "ready", ...result })
  }, [confirmVerified])

  useEffect(() => {
    if (!open) return
    setDob("")
    let cached = false
    try {
      cached = window.localStorage.getItem(ADULT_VERIFIED_KEY) === "1"
    } catch {}
    if (cached) {
      // Server still enforces the age gate on every mature request.
      confirmVerified()
      return
    }
    void loadStatus()
  }, [open, loadStatus, confirmVerified])

  const gate = view.phase === "ready" ? view : null

  const enable = async () => {
    if (!gate || gate.kind === "error" || gate.kind === "sign_in_required") return
    setBusy(true)
    setError(null)
    try {
      let adult = gate.kind === "verified_adult"
      if (gate.kind === "needs_dob") {
        if (!dob) {
          setError("Enter your date of birth.")
          return
        }
        const saved = await setDateOfBirth(dob)
        adult = saved.adult
        setView(
          adult
            ? { phase: "ready", kind: "verified_adult" }
            : { phase: "ready", kind: "underage" },
        )
        if (!adult) {
          setError("Mature mode stays off. That date of birth is under 18.")
          return
        }
      } else if (gate.kind === "underage") {
        setError("Mature mode stays off. Your date of birth on file is under 18.")
        return
      }
      if (adult) confirmVerified()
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
            explicit romance. Every character in those scenes is an adult. The story never includes minors.
          </DialogDescription>
        </DialogHeader>

        {view.phase === "loading" ? (
          <p className="text-sm text-muted-foreground">Checking your account…</p>
        ) : gate?.kind === "error" ? (
          <div className="space-y-3">
            <p className="text-sm text-destructive">{gate.message}</p>
            <Button type="button" variant="outline" className="w-full" onClick={() => void loadStatus()}>
              Try again
            </Button>
          </div>
        ) : gate?.kind === "sign_in_required" ? (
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
        ) : gate ? (
          <div className="space-y-3">
            {gate.kind === "verified_adult" || gate.kind === "underage" ? (
              <p className="text-sm text-foreground">
                {gate.kind === "verified_adult"
                  ? "Your date of birth is on file and you are 18 or older."
                  : "Your date of birth is on file. It is under 18, so mature mode stays off."}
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
              disabled={busy || gate.kind === "underage"}
              className="w-full"
            >
              {busy
                ? "Saving…"
                : gate.kind === "verified_adult"
                  ? "Turn on mature mode"
                  : gate.kind === "needs_dob"
                    ? "Save date of birth and continue"
                    : "Turn on mature mode"}
            </Button>
          </div>
        ) : null}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} variant="outline" className="w-full">
            Go Back
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}