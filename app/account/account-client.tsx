"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"
import { Crown, KeyRound, Loader2, LogOut, Sparkles } from "lucide-react"

interface AccountClientProps {
  plan: { id: string; name: string; priceUsd: number } | null
  quota: { used: number; limit: number | null }
  renewsAt: string | null
  cancelAtPeriodEnd: boolean
}

export function AccountClient({ plan, quota, renewsAt, cancelAtPeriodEnd }: AccountClientProps) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")

  const pct =
    quota.limit && quota.limit > 0 ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0

  const handleCancelSubscription = async () => {
    setBusy("cancel")
    try {
      const { error } = await authClient.subscription.cancel({ returnUrl: "/account" })
      if (error) {
        toast.error(error.message ?? "Could not start cancellation — please try again.")
      }
      // On success the browser redirects to the Stripe billing portal.
    } finally {
      setBusy(null)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy("password")
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })
      if (error) {
        toast.error(error.message ?? "Could not change password")
        return
      }
      toast.success("Password changed")
      setShowPasswordForm(false)
      setCurrentPassword("")
      setNewPassword("")
    } finally {
      setBusy(null)
    }
  }

  const handleSignOut = async () => {
    setBusy("signout")
    try {
      await authClient.signOut()
      router.push("/")
      router.refresh()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Subscription */}
      <section className="panel-ornate p-5 reveal reveal-3">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="size-4 text-primary" />
          <h2 className="font-display text-sm tracking-wide">Subscription</h2>
        </div>

        {plan ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <p className="text-lg font-display text-gilt">{plan.name}</p>
              <p className="text-sm text-muted-foreground">${plan.priceUsd}/month</p>
            </div>
            {renewsAt && (
              <p className="text-xs text-muted-foreground">
                {cancelAtPeriodEnd ? "Ends" : "Renews"} {new Date(renewsAt).toLocaleDateString()}
                {cancelAtPeriodEnd && " — cancellation scheduled"}
              </p>
            )}

            {/* Quota meter */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>AI turns this month</span>
                <span>
                  {quota.used}
                  {quota.limit ? ` / ${quota.limit}` : " · unlimited"}
                </span>
              </div>
              {quota.limit && (
                <div className="h-1.5 rounded-full bg-[oklch(0.2_0.014_55)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${pct >= 90 ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <Button asChild variant="outline" size="sm" className="btn-rune border-0 flex-1">
                <Link href="/pricing">Change Plan</Link>
              </Button>
              {!cancelAtPeriodEnd && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive bg-transparent"
                      disabled={busy !== null}
                    >
                      {busy === "cancel" ? <Loader2 className="size-3.5 animate-spin" /> : "Cancel Subscription"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="panel-ornate border-0">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-display">Cancel your subscription?</AlertDialogTitle>
                      <AlertDialogDescription>
                        You&apos;ll keep {plan.name} until the end of your current billing period, then drop to
                        the free tier. You can resubscribe anytime. We&apos;ll take you to our secure billing
                        portal to confirm.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep my plan</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={handleCancelSubscription}
                      >
                        Continue to cancel
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground italic">
              You&apos;re on the free tier — {quota.used}
              {quota.limit ? ` of ${quota.limit}` : ""} AI turns used this month.
            </p>
            <Button asChild className="w-full btn-ember border-0 font-display tracking-wide">
              <Link href="/pricing">
                <Sparkles className="size-4 mr-2" />
                Upgrade Your Legend
              </Link>
            </Button>
          </div>
        )}
      </section>

      {/* Security */}
      <section className="panel-ornate p-5 reveal reveal-4">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" />
            <h2 className="font-display text-sm tracking-wide">Security</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-primary"
            onClick={() => setShowPasswordForm((s) => !s)}
          >
            {showPasswordForm ? "Close" : "Change password"}
          </Button>
        </div>

        {showPasswordForm && (
          <form onSubmit={handleChangePassword} className="space-y-3 pt-3">
            <div className="space-y-1.5">
              <Label htmlFor="current-password" className="eyebrow">Current password</Label>
              <Input
                id="current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="h-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password" className="eyebrow">New password</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className="h-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20"
              />
            </div>
            <Button type="submit" size="sm" className="btn-ember border-0" disabled={busy !== null}>
              {busy === "password" ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : null}
              Update password
            </Button>
          </form>
        )}
      </section>

      {/* Sign out */}
      <div className="reveal reveal-5">
        <Button
          variant="ghost"
          className="w-full text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
          disabled={busy !== null}
        >
          <LogOut className="size-4 mr-2" />
          {busy === "signout" ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </div>
  )
}
