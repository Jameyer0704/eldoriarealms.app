"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  readCookiePrefsFromDocument,
  writeStoredCookiePrefs,
  type CookiePrefs,
} from "@/lib/legal/cookie-prefs"

interface CookiePreferencesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CookiePreferencesDialog({ open, onOpenChange }: CookiePreferencesDialogProps) {
  const [analytics, setAnalytics] = useState(false)
  const gpc =
    typeof navigator !== "undefined" &&
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true

  useEffect(() => {
    if (!open) return
    const stored = readCookiePrefsFromDocument()
    setAnalytics(stored?.analytics ?? false)
  }, [open])

  const save = (prefs: CookiePrefs) => {
    writeStoredCookiePrefs(prefs)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="panel-ornate border-0 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Cookie preferences</DialogTitle>
          <DialogDescription>
            Essential cookies keep you signed in. Analytics stay off unless you allow them.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center gap-3 min-h-11">
            <Checkbox id="essential-cookies" checked disabled />
            <Label htmlFor="essential-cookies" className="text-sm font-normal">
              Essential — always on
            </Label>
          </div>
          <div className="flex items-center justify-between gap-3 min-h-11">
            <Label htmlFor="analytics-cookies" className="text-sm font-normal flex-1">
              Analytics (Vercel Analytics and Sentry Replay)
            </Label>
            <Switch
              id="analytics-cookies"
              checked={analytics && !gpc}
              disabled={gpc}
              onCheckedChange={setAnalytics}
            />
          </div>
          {gpc ? (
            <p className="text-xs text-muted-foreground">
              Your browser sent Global Privacy Control, so analytics remain off.
            </p>
          ) : null}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => save({ v: 1, analytics: gpc ? false : analytics })}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}