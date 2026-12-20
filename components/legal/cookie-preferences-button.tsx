"use client"

import { Button } from "@/components/ui/button"

export function CookiePreferencesButton() {
  return (
    <Button
      type="button"
      variant="link"
      className="inline-flex items-center min-h-11 min-w-11 h-auto px-0 text-xs text-muted-foreground font-normal"
      onClick={() => window.dispatchEvent(new CustomEvent("eldoria-open-cookie-prefs"))}
    >
      Cookie Preferences
    </Button>
  )
}