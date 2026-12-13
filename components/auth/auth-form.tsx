"use client"

import { useCallback, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { claimGuestGames, recordLegalAcceptance } from "@/app/actions/auth-actions"
import { Checkbox } from "@/components/ui/checkbox"
import { SiteFooter } from "@/components/legal/site-footer"
import { toast } from "sonner"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { SocialSignInButtons } from "@/components/auth/social-sign-in-buttons"
import {
  authSwitchHref,
  guestContinueHref,
  type SocialProviderAvailability,
} from "@/lib/auth-return-path"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { cn } from "@/lib/utils"

interface AuthFormProps {
  mode: "login" | "signup"
  providers: SocialProviderAvailability
  returnPath?: string
}

// Username sign-in support: identifiers without "@" map to internal emails.
// "Admin" resolves to the seeded administrator account.
function resolveIdentifier(raw: string): string {
  const v = raw.trim()
  if (v.includes("@")) return v
  return `${v.toLowerCase()}@users.eldoria.app`
}

export function AuthForm({ mode, providers, returnPath = "/" }: AuthFormProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [agreedToLegal, setAgreedToLegal] = useState(false)
  const [claimFailed, setClaimFailed] = useState(false)

  const isSignup = mode === "signup"
  const hasSocial = providers.google || providers.apple

  const focusLegalTerms = useCallback(() => {
    const el = document.getElementById("legal-terms")
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
    if (el instanceof HTMLElement) el.focus()
  }, [])

  const legalTermsRow = (highlightWhenUnchecked: boolean) => (
    <div
      className={cn(
        "flex items-start gap-3 min-h-11 rounded-md transition-colors",
        highlightWhenUnchecked && !agreedToLegal
          ? "border border-primary/50 bg-primary/10 ring-1 ring-primary/25 p-3"
          : highlightWhenUnchecked
            ? "border border-border/40 p-3"
            : "p-0",
      )}
    >
      <Checkbox
        id="legal-terms"
        checked={agreedToLegal}
        onCheckedChange={(v) => setAgreedToLegal(v === true)}
        className="mt-1"
      />
      <label htmlFor="legal-terms" className="text-sm text-muted-foreground leading-snug cursor-pointer">
        I agree to the{" "}
        <Link href="/terms" className="text-primary underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-primary underline">
          Privacy Policy
        </Link>
        .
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)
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
            (isSignup ? "Could not create your account." : "Those credentials don't match our records."),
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
          toast.success(`Welcome! ${claimed} guest ${claimed === 1 ? "game" : "games"} now belong to your account.`)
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
    <div className="min-h-dvh bg-arcane grain text-foreground relative overflow-hidden">
      {/* Backdrop art */}
      <div className="absolute inset-0 opacity-25">
        <Image
          src="/images/hero-banner.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.09_0.01_55/0.7)] via-[oklch(0.09_0.01_55/0.85)] to-[oklch(0.09_0.01_55)]" />
      </div>

      <div className="relative z-10 min-h-dvh flex flex-col items-center justify-center px-4 py-10">
        {/* Wordmark */}
        <Link href="/" className="mb-8 text-center group reveal reveal-1">
          <span className="eyebrow block mb-1">Living Realms</span>
          <span className="font-display text-3xl font-bold tracking-widest text-gilt group-hover:brightness-110 transition">
            ELDORIA
          </span>
        </Link>

        <div className="w-full max-w-sm panel-ornate corners p-7 reveal reveal-2">
          <div className="text-center mb-6">
            <h1 className="font-display text-xl tracking-wide">
              {isSignup ? "Begin Your Legend" : "Welcome Back, Adventurer"}
            </h1>
            <p className="text-sm text-muted-foreground italic mt-1">
              {isSignup
                ? "Your campaigns, characters, and victories — kept safe."
                : "The realm has missed you."}
            </p>
          </div>

          {hasSocial && (
            <>
              {isSignup && <div className="mb-3">{legalTermsRow(true)}</div>}
              <SocialSignInButtons
                providers={providers}
                returnPath={returnPath}
                recordLegalOnSuccess={isSignup}
                legalAccepted={agreedToLegal}
                onRequireLegal={isSignup ? focusLegalTerms : undefined}
              />
              <p className="relative text-center text-xs text-muted-foreground my-4">
                <span className="bg-[oklch(0.11_0.012_55)] px-2 relative z-10">or continue with email</span>
                <span className="absolute inset-x-0 top-1/2 h-px bg-border/60" aria-hidden />
              </p>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="eyebrow">Display name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Thalia the Bold"
                  autoComplete="name"
                  className="h-11 text-base bg-[oklch(0.13_0.012_55/0.8)] border-primary/20 focus-visible:border-primary/50"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="eyebrow">{isSignup ? "Email" : "Email or username"}</Label>
              <Input
                id="email"
                type={isSignup ? "email" : "text"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isSignup ? "you@example.com" : "you@example.com"}
                autoComplete={isSignup ? "email" : "username"}
                className="h-11 text-base bg-[oklch(0.13_0.012_55/0.8)] border-primary/20 focus-visible:border-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="eyebrow">Password</Label>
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
                  className="h-11 text-base pr-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20 focus-visible:border-primary/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {isSignup && !hasSocial && legalTermsRow(false)}

            {error && (
              <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2 animate-shake">
                {error}
              </p>
            )}

            {claimFailed ? (
              <div className="space-y-2">
                <Button
                  type="button"
                  className="w-full min-h-12 text-base btn-ember border-0 font-display tracking-wide"
                  disabled={isSubmitting}
                  onClick={() => void retryClaim()}
                >
                  {isSubmitting ? (
                    <><Loader2 className="size-4 mr-2 animate-spin" />One moment...</>
                  ) : (
                    "Try again"
                  )}
                </Button>
                <Link
                  href="/"
                  className="inline-flex min-h-11 w-full items-center justify-center text-sm text-muted-foreground hover:text-primary"
                >
                  Go to the lobby
                </Link>
              </div>
            ) : (
              <Button
                type="submit"
                className="w-full h-12 btn-ember border-0 font-display tracking-wide text-base"
                disabled={isSubmitting || (isSignup && !agreedToLegal)}
              >
                {isSubmitting ? (
                  <><Loader2 className="size-4 mr-2 animate-spin" />One moment...</>
                ) : isSignup ? (
                  "Create Account"
                ) : (
                  "Enter the Realm"
                )}
              </Button>
            )}
          </form>

          <div className="divider-ornate my-5 opacity-50" />

          <div className="space-y-2 text-center">
            {!isSignup && (
              <p className="text-sm text-muted-foreground">
                <Link href="/forgot-password" className="text-primary hover:underline">Forgot your password?</Link>
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {isSignup ? (
                <>
                  Already sworn in?{" "}
                  <Link href={authSwitchHref("login", returnPath)} className="text-primary hover:underline">
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  New to Eldoria?{" "}
                  <Link href={authSwitchHref("signup", returnPath)} className="text-primary hover:underline">
                    Create an account
                  </Link>
                </>
              )}
            </p>
            <p className="text-xs text-muted-foreground/70">
              <Link href={guestContinueHref(returnPath)} className="hover:text-primary transition-colors">
                ← Continue as guest
              </Link>
            </p>
          </div>
        </div>
        <SiteFooter />
      </div>
    </div>
  )
}
