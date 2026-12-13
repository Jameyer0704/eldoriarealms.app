"use client"

import { useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import {
  buildSocialAuthCallbackURL,
  type SocialProviderAvailability,
} from "@/lib/auth-return-path"

type SocialSignInButtonsProps = {
  providers: SocialProviderAvailability
  returnPath: string
  /** Sign-up surface: record legal acceptance on OAuth return via `/auth/continue?legal=1`. */
  recordLegalOnSuccess?: boolean
}

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  )
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

export function SocialSignInButtons({
  providers,
  returnPath,
  recordLegalOnSuccess = false,
}: SocialSignInButtonsProps) {
  const [busy, setBusy] = useState<"google" | "apple" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const anyProvider = providers.google || providers.apple
  if (!anyProvider) return null

  const callbackURL = buildSocialAuthCallbackURL(returnPath, {
    recordLegal: recordLegalOnSuccess,
  })

  const startSocial = async (provider: "google" | "apple") => {
    if (busy) return
    setBusy(provider)
    setError(null)
    try {
      const result = await authClient.signIn.social({ provider, callbackURL })
      if (result.error) {
        setError(result.error.message ?? "Could not start sign-in. Try again or use email instead.")
        setBusy(null)
      }
    } catch {
      setError("Could not start sign-in. Try again or use email instead.")
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3">
      {providers.apple && (
        <Button
          type="button"
          variant="outline"
          className="w-full min-h-[48px] h-12 bg-[oklch(0.12_0.01_55)] border-border/80 text-foreground font-medium"
          disabled={Boolean(busy)}
          onClick={() => startSocial("apple")}
        >
          {busy === "apple" ? (
            <Loader2 className="size-5 mr-2 animate-spin" aria-hidden />
          ) : (
            <AppleIcon className="size-5 mr-2" />
          )}
          Continue with Apple
        </Button>
      )}
      {providers.google && (
        <Button
          type="button"
          variant="outline"
          className="w-full min-h-[48px] h-12 bg-[oklch(0.98_0.01_55)] text-[oklch(0.2_0.02_55)] border-border/80 font-medium hover:bg-white"
          disabled={Boolean(busy)}
          onClick={() => startSocial("google")}
        >
          {busy === "google" ? (
            <Loader2 className="size-5 mr-2 animate-spin text-[oklch(0.2_0.02_55)]" aria-hidden />
          ) : (
            <GoogleIcon className="size-5 mr-2" />
          )}
          Continue with Google
        </Button>
      )}
      {recordLegalOnSuccess && (
        <p className="text-sm text-muted-foreground leading-snug text-center px-1">
          By continuing, you agree to the{" "}
          <Link href="/terms" className="text-primary underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-primary underline">
            Privacy Policy
          </Link>
          .
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
          {error}
        </p>
      )}
    </div>
  )
}