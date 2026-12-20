"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { SIGNUP_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/signup-consent-copy"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { claimGuestGames, recordLegalAcceptance } from "@/app/actions/auth-actions"
import { Checkbox } from "@/components/ui/checkbox"
import { AuthShell } from "./auth-shell"
import styles from "./auth-shell.module.css"
import { toast } from "sonner"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { SocialSignInButtons } from "@/components/auth/social-sign-in-buttons"
import {
  authSwitchHref,
  buildSocialAuthCallbackURL,
  buildSocialAuthErrorCallbackURL,
  type SocialProviderAvailability,
} from "@/lib/auth-return-path"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { cn } from "@/lib/utils"
import { attestSignupAge } from "@/app/actions/signup-age-actions"
import { SIGNUP_AGE_BLOCKED_SESSION_KEY, UNDER13_SIGNUP_MESSAGE } from "@/lib/auth/signup-age"

interface AuthFormProps {
  mode: "login" | "signup"
  providers: SocialProviderAvailability
  returnPath?: string
  /** First-time social users resume this provider after the existing age step. */
  resumeSocial?: "google" | "apple" | null
}

// Username sign-in support: identifiers without "@" map to internal emails.
// "Admin" resolves to the seeded administrator account.
function resolveIdentifier(raw: string): string {
  const v = raw.trim()
  if (v.includes("@")) return v
  return `${v.toLowerCase()}@users.eldoria.app`
}

export function AuthForm({ mode, providers, returnPath = "/", resumeSocial = null }: AuthFormProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [agreedToLegal, setAgreedToLegal] = useState(false)
  const [legalMessage, setLegalMessage] = useState<string | null>(null)
  const [claimFailed, setClaimFailed] = useState(false)
  const [signupStep, setSignupStep] = useState<"age" | "account">("age")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [ageBlocked, setAgeBlocked] = useState(false)

  const isSignup = mode === "signup"

  useEffect(() => {
    if (!isSignup || typeof window === "undefined") return
    if (window.sessionStorage.getItem(SIGNUP_AGE_BLOCKED_SESSION_KEY) === "1") {
      setAgeBlocked(true)
    }
  }, [isSignup])

  const focusLegalTerms = useCallback(() => {
    const el = document.getElementById("legal-terms")
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "center" })
    if (el instanceof HTMLElement) el.focus()
  }, [])

  const legalTermsRow = (highlightWhenUnchecked: boolean) => (
    <div
      className={cn(
        "flex items-start gap-3 min-h-11 rounded-md transition-colors",
        highlightWhenUnchecked && !agreedToLegal
          ? "border-2 border-primary bg-primary/15 p-3"
          : highlightWhenUnchecked
            ? "border border-border/40 p-3"
            : "p-0",
      )}
    >
      <Checkbox
        id="legal-terms"
        checked={agreedToLegal}
        onCheckedChange={(v) => {
          setAgreedToLegal(v === true)
          if (v === true) setLegalMessage(null)
        }}
        className="mt-1"
      />
      <label
        htmlFor="legal-terms"
        className="text-base text-muted-foreground leading-snug cursor-pointer"
      >
        {SIGNUP_LEGAL_CHECKBOX_TEXT}
      </label>
    </div>
  )

  const retryClaim = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      await claimGuestGames()
      setClaimFailed(false)
      window.location.assign(returnPath)
    } catch {
      setClaimFailed(true)
      setError("We saved your login, but the guest story is not attached yet. Try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const continueFromAge = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await attestSignupAge(dateOfBirth)
      if (!result.ok) {
        if (result.message === UNDER13_SIGNUP_MESSAGE) {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(SIGNUP_AGE_BLOCKED_SESSION_KEY, "1")
          }
          setAgeBlocked(true)
        } else {
          setError(result.message)
        }
        return
      }
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(SIGNUP_AGE_BLOCKED_SESSION_KEY)
      }
      setAgeBlocked(false)
      if (resumeSocial) {
        const callbackURL = buildSocialAuthCallbackURL(returnPath)
        const oauth = await authClient.signIn.social({
          provider: resumeSocial,
          callbackURL,
          errorCallbackURL: buildSocialAuthErrorCallbackURL(returnPath, resumeSocial),
        })
        if (oauth.error) {
          setError(oauth.error.message ?? "Could not start sign-in. Try again or use email instead.")
        }
        return
      }
      setSignupStep("account")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (isSignup && !agreedToLegal) {
      setLegalMessage("Agree to the Terms of Service and Privacy Policy to create your account.")
      focusLegalTerms()
      return
    }
    setIsSubmitting(true)
    setError(null)
    setLegalMessage(null)
    setClaimFailed(false)
    try {
      const identifier = resolveIdentifier(email)
      const result = isSignup
        ? await authClient.signUp.email({
            name: name.trim() || identifier.split("@")[0],
            email: identifier,
            password,
          })
        : await authClient.signIn.email({ email: identifier, password })

      if (result.error) {
        setError(
          result.error.message ??
            (isSignup
              ? "Could not create your account."
              : "Those credentials don't match our records."),
        )
        return
      }

      if (isSignup) {
        await recordLegalAcceptance()
        trackFunnel("signup")
      }

      try {
        const { claimed } = await claimGuestGames()
        if (claimed > 0) {
          toast.success(
            `Welcome! ${claimed} guest ${claimed === 1 ? "game" : "games"} now belong to your account.`,
          )
        }
      } catch {
        setClaimFailed(true)
        setError("We saved your login, but the guest story is not attached yet. Try again.")
        return
      }

      // Hard navigation to the lobby: a soft router.push + refresh can race the
      // freshly-set session cookie and re-render the lobby as a guest. A full
      // load guarantees the server sees the new session and shows the account's
      // campaigns.
      window.location.assign(returnPath)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={
        isSignup && ageBlocked
          ? "Age requirement"
          : isSignup && signupStep === "age"
            ? "Date of birth"
            : isSignup
              ? "Create your account"
              : "Log in"
      }
      description={
        isSignup && ageBlocked
          ? undefined
          : isSignup && signupStep === "age"
            ? "We use this only to confirm you can create an account."
            : isSignup
              ? "Your tales stay with this account."
              : "Pick up the tale where you left it."
      }
    >
      {isSignup && ageBlocked ? (
        <div className="space-y-4">
          <p className="text-base text-foreground">{UNDER13_SIGNUP_MESSAGE}</p>
          <Button asChild variant="outline" className="min-h-11 w-full text-base">
            <Link href="/">Back to Eldoria</Link>
          </Button>
        </div>
      ) : isSignup && signupStep === "age" ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void continueFromAge()
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="dob" className="text-base">
              Date of birth
            </Label>
            <Input
              id="dob"
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="h-11 text-base"
              autoComplete="bday"
            />
          </div>
          {error ? (
            <p role="alert" className="text-base text-destructive">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            className="min-h-11 w-full text-base"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 aria-hidden className="size-4 animate-spin" />
                Checking…
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-base">
                Display name
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Thalia the Bold"
                autoComplete="name"
                className="h-11 text-base"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-base">
              {isSignup ? "Email" : "Email or username"}
            </Label>
            <Input
              id="email"
              type={isSignup ? "email" : "text"}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete={isSignup ? "email" : "username"}
              className="h-11 text-base"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-base">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? "At least 8 characters" : "Your password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="h-11 text-base pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {isSignup ? legalTermsRow(true) : null}
          {legalMessage ? (
            <p id="legal-terms-message" role="alert" className="text-base text-destructive">
              {legalMessage}
            </p>
          ) : null}

          {error && (
            <p
              role="alert"
              className="text-base text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2"
            >
              {error}
            </p>
          )}

          {claimFailed ? (
            <div className="space-y-2">
              <Button
                type="button"
                className="w-full min-h-11 text-base"
                disabled={isSubmitting}
                onClick={() => void retryClaim()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    One moment...
                  </>
                ) : (
                  "Try again"
                )}
              </Button>
              <Link
                href="/"
                className="inline-flex min-h-11 w-full items-center justify-center text-base text-muted-foreground hover:text-foreground"
              >
                Go to the lobby
              </Link>
            </div>
          ) : (
            <Button
              type="submit"
              className="w-full min-h-11 bg-primary text-base text-primary-foreground"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  One moment...
                </>
              ) : isSignup ? (
                "Create account"
              ) : (
                "Log in"
              )}
            </Button>
          )}
          <div className={styles.divider}>or</div>
          <SocialSignInButtons
            providers={providers}
            returnPath={returnPath}
            recordLegalOnSuccess={isSignup}
            legalAccepted={agreedToLegal}
            signupAgeOk={!isSignup || signupStep === "account"}
            onRequireLegal={isSignup ? focusLegalTerms : undefined}
            routeNewUsersThroughSignupAge={!isSignup}
          />
        </form>
      )}

      <div className={styles.links}>
        {!isSignup && (
          <p className="text-base text-muted-foreground">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-11 items-center text-foreground underline-offset-4 hover:underline"
            >
              Forgot your password?
            </Link>
          </p>
        )}
        <p className="text-base text-muted-foreground">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <Link
                href={authSwitchHref("login", returnPath)}
                className="text-foreground underline-offset-4 hover:underline"
              >
                Log in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link
                href={authSwitchHref("signup", returnPath)}
                className="text-foreground underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </AuthShell>
  )
}
