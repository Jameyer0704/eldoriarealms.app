"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import {
  buildSocialAuthCallbackURL,
  buildSocialAuthErrorCallbackURL,
  type SocialProviderAvailability,
} from "@/lib/auth-return-path"

type SocialSignInButtonsProps = {
  providers: SocialProviderAvailability
  returnPath: string
  /** Sign-up surface: require explicit checkbox before OAuth; record via `/auth/continue?legal=1`. */
  recordLegalOnSuccess?: boolean
  legalAccepted?: boolean
  signupAgeOk?: boolean
  onRequireLegal?: () => void
  /** Login surface: send first-time OAuth create failures back through signup age. */
  routeNewUsersThroughSignupAge?: boolean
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

const LEGAL_ALERT_GOOGLE =
  "Please check the Terms & Privacy box above before continuing with Google."
const LEGAL_ALERT_APPLE =
  "Please check the Terms & Privacy box above before continuing with Apple."

export function SocialSignInButtons({
  providers,
  returnPath,
  recordLegalOnSuccess = false,
  legalAccepted = true,
  signupAgeOk = true,
  onRequireLegal,
  routeNewUsersThroughSignupAge = false,
}: SocialSignInButtonsProps) {
  const [busy, setBusy] = useState<"google" | "apple" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [legalAlert, setLegalAlert] = useState<string | null>(null)

  const disabledByLegal = recordLegalOnSuccess && (!legalAccepted || !signupAgeOk)
  const callbackURL = buildSocialAuthCallbackURL(returnPath, {
    recordLegal: recordLegalOnSuccess && legalAccepted,
  })

  useEffect(() => {
    if (legalAccepted) setLegalAlert(null)
  }, [legalAccepted])

  const startSocial = async (provider: "google" | "apple") => {
    if (busy) return
    if (disabledByLegal) {
      setLegalAlert(provider === "google" ? LEGAL_ALERT_GOOGLE : LEGAL_ALERT_APPLE)
      onRequireLegal?.()
      return
    }
    if (provider === "google" && !providers.google) {
      setError("Google sign-in is not configured on this server.")
      return
    }
    if (provider === "apple" && !providers.apple) return
    setBusy(provider)
    setError(null)
    setLegalAlert(null)
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL,
        ...(routeNewUsersThroughSignupAge
          ? { errorCallbackURL: buildSocialAuthErrorCallbackURL(returnPath, provider) }
          : {}),
      })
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
        <div className="space-y-1.5">
          <Button
            type="button"
            variant="outline"
            className="w-full min-h-11 border-border bg-background text-base text-foreground"
            disabled={Boolean(busy)}
            aria-disabled={disabledByLegal || undefined}
            onClick={() => void startSocial("apple")}
          >
            {busy === "apple" ? (
              <Loader2 className="size-5 mr-2 animate-spin" aria-hidden />
            ) : (
              <AppleIcon className="size-5 mr-2" />
            )}
            Continue with Apple
          </Button>
          {disabledByLegal && recordLegalOnSuccess && (
            <p className="text-xs text-muted-foreground text-center leading-snug">
              Check the Terms &amp; Privacy box above to continue with Apple
            </p>
          )}
        </div>
      )}
      <div className="space-y-1.5">
        <Button
          type="button"
          variant="outline"
          className="w-full min-h-11 border-border bg-card text-base text-foreground"
          disabled={Boolean(busy)}
          aria-disabled={disabledByLegal || undefined}
          onClick={() => void startSocial("google")}
        >
          {busy === "google" ? (
            <Loader2 className="size-5 mr-2 animate-spin text-foreground" aria-hidden />
          ) : (
            <GoogleIcon className="size-5 mr-2" />
          )}
          Continue with Google
        </Button>
        {disabledByLegal && recordLegalOnSuccess && (
          <p className="text-xs text-muted-foreground text-center leading-snug">
            Check the Terms &amp; Privacy box above to continue with Google
          </p>
        )}
      </div>
      {legalAlert && (
        <p
          role="alert"
          className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2"
        >
          {legalAlert}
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