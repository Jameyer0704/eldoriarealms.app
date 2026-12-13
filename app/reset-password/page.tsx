"use client"

import { useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { SiteFooter } from "@/components/legal/site-footer"

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (password !== confirm) {
      setError("Passwords don't match.")
      return
    }
    if (!token) {
      setError("This reset link is invalid or has expired — request a new one.")
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await authClient.resetPassword({ newPassword: password, token })
      if (result.error) {
        setError(result.error.message ?? "Could not reset your password — the link may have expired.")
        return
      }
      toast.success("Password updated — welcome back!")
      router.push("/login")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-sm panel-ornate corners p-7 reveal reveal-1">
      <div className="text-center mb-6">
        <h1 className="font-display text-xl tracking-wide">Forge a New Passphrase</h1>
        <p className="text-sm text-muted-foreground italic mt-1">Choose a new password for your account.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password" className="eyebrow">New password</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            className="h-11 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20 focus-visible:border-primary/50"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm" className="eyebrow">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat the new password"
            autoComplete="new-password"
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
            <><Loader2 className="size-4 mr-2 animate-spin" />Saving...</>
          ) : (
            "Set new password"
          )}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          <Link href="/forgot-password" className="text-primary hover:underline">Request a new link</Link>
        </p>
      </form>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground flex flex-col items-center justify-center px-4">
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
      <SiteFooter />
    </div>
  )
}
