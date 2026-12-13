"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { Loader2, MailCheck } from "lucide-react"
import { SiteFooter } from "@/components/legal/site-footer"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      })
      if (result.error) {
        setError(result.error.message ?? "Could not send the reset email.")
        return
      }
      setSent(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground flex items-center justify-center px-4">
      <div className="w-full max-w-sm panel-ornate corners p-7 reveal reveal-1">
        <div className="text-center mb-6">
          <h1 className="font-display text-xl tracking-wide">Lost Your Passphrase?</h1>
          <p className="text-sm text-muted-foreground italic mt-1">
            We&apos;ll send a reset link to your email.
          </p>
        </div>

        {sent ? (
          <div className="text-center space-y-4">
            <MailCheck className="size-10 text-primary mx-auto" aria-hidden />
            <p className="text-sm text-muted-foreground">
              If an account exists for <span className="text-foreground">{email}</span>, a reset
              link is on its way. Check your inbox (and spam folder).
            </p>
            <Button asChild variant="outline" className="btn-rune border-0">
              <Link href="/login">Back to login</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="eyebrow">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20 focus-visible:border-primary/50"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="w-full h-12 btn-ember border-0 font-display tracking-wide"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <><Loader2 className="size-4 mr-2 animate-spin" />Sending...</>
              ) : (
                "Send reset link"
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">Back to login</Link>
            </p>
          </form>
        )}
      </div>
      <SiteFooter />
    </div>
  )
}
