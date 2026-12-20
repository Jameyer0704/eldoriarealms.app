"use client"

import { useEffect, useState } from "react"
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
import { setDateOfBirth } from "@/app/actions/auth-actions"
import { TermsReacceptDialog } from "@/components/legal/terms-reaccept-dialog"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { toast } from "sonner"
import {
  Cake,
  Crown,
  Gem,
  KeyRound,
  Loader2,
  LogOut,
  MonitorSmartphone,
  Skull,
  Sparkles,
  UserRound,
} from "lucide-react"
import { InviteFriendCard } from "@/components/growth/invite-friend-card"
import { MilestonesStrip } from "@/components/hud/milestones-strip"
import type { MilestoneStatus } from "@/lib/game/milestones"
import { CampaignStatsSummary } from "@/components/game/campaign-stats-summary"
import type { AdventurerStats } from "@/lib/game/campaign-stats"
import { PrimaryAction } from "@/components/ui/primary-action"
import { MatureOptInControl } from "@/components/account/mature-opt-in"
import { accountPlanPriceLabel } from "@/lib/billing/account-plan-price"

interface AccountClientProps {
  talePrimaryHref: string
  talePrimaryLabel: string
  stats: AdventurerStats
  milestones: MilestoneStatus[]
  plan: { id: string; name: string; priceUsd: number; annualPriceUsd: number } | null
  billingInterval: "month" | "year"
  quota: { used: number; limit: number | null; credits: number; window: "day" | "month" }
  renewsAt: string | null
  cancelAtPeriodEnd: boolean
  email: string
  emailVerified: boolean
  dobSet: boolean
  adult: boolean
  matureEnabled: boolean
  legalStatus: LegalAcceptanceStatus
}

interface DeviceSession {
  id: string
  token: string
  userAgent?: string | null
  ipAddress?: string | null
  createdAt: Date | string
}

const VERIFY_RESEND_COOLDOWN_SEC = 60
const VERIFY_RESEND_UNTIL_KEY = "eldoria-verify-resend-until"

function remainingVerifyCooldownSec(): number {
  if (typeof window === "undefined") return 0
  const until = Number(window.sessionStorage.getItem(VERIFY_RESEND_UNTIL_KEY) ?? "0")
  if (!Number.isFinite(until) || until <= 0) return 0
  return Math.max(0, Math.ceil((until - Date.now()) / 1000))
}

function startVerifyCooldown(): number {
  const until = Date.now() + VERIFY_RESEND_COOLDOWN_SEC * 1000
  window.sessionStorage.setItem(VERIFY_RESEND_UNTIL_KEY, String(until))
  return VERIFY_RESEND_COOLDOWN_SEC
}

export function AccountClient({
  talePrimaryHref,
  talePrimaryLabel,
  stats,
  milestones,
  plan,
  billingInterval,
  quota,
  renewsAt,
  cancelAtPeriodEnd,
  email,
  emailVerified,
  dobSet,
  adult,
  matureEnabled,
  legalStatus,
}: AccountClientProps) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [verifyCooldown, setVerifyCooldown] = useState(0)
  const [verifyMessage, setVerifyMessage] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  )
  const [dob, setDob] = useState("")
  const [deleteConfirm, setDeleteConfirm] = useState("")
  const [devices, setDevices] = useState<DeviceSession[] | null>(null)
  const [legalResolved, setLegalResolved] = useState(legalStatus !== "required")

  const pct =
    quota.limit && quota.limit > 0 ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0

  useEffect(() => {
    setVerifyCooldown(remainingVerifyCooldownSec())
  }, [])

  useEffect(() => {
    if (verifyCooldown <= 0) return
    const timer = window.setTimeout(() => setVerifyCooldown(remainingVerifyCooldownSec()), 1000)
    return () => window.clearTimeout(timer)
  }, [verifyCooldown])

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

  const handleResendVerification = async () => {
    if (emailVerified || verifyCooldown > 0 || busy !== null) return
    setBusy("verify")
    setVerifyMessage(null)
    try {
      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/account",
      })
      if (error) {
        setVerifyMessage({
          kind: "error",
          text: error.message ?? "Could not send the verification email. Try again in a minute.",
        })
        if (error.status === 429) setVerifyCooldown(startVerifyCooldown())
        return
      }
      setVerifyMessage({
        kind: "success",
        text: "Verification email sent. Check your inbox.",
      })
      setVerifyCooldown(startVerifyCooldown())
    } catch (err) {
      setVerifyMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not send the verification email. Try again in a minute.",
      })
    } finally {
      setBusy(null)
    }
  }

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy("email")
    try {
      const { error } = await authClient.changeEmail({
        newEmail: newEmail.trim(),
        callbackURL: "/account",
      })
      if (error) {
        toast.error(error.message ?? "Could not change email")
        return
      }
      toast.success("Check your inbox to confirm the new address")
      setShowEmailForm(false)
      setNewEmail("")
    } finally {
      setBusy(null)
    }
  }

  const handleSetDob = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy("dob")
    try {
      const { adult: nowAdult } = await setDateOfBirth(dob)
      toast.success(
        nowAdult
          ? "Date of birth saved. You can turn mature mode on in a game."
          : "Date of birth saved.",
      )
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save date of birth")
    } finally {
      setBusy(null)
    }
  }

  const loadDevices = async () => {
    setBusy("devices")
    try {
      const { data, error } = await authClient.listSessions()
      if (error) {
        toast.error(error.message ?? "Could not load sessions")
        return
      }
      setDevices((data ?? []) as DeviceSession[])
    } finally {
      setBusy(null)
    }
  }

  const revokeDevice = async (token: string) => {
    setBusy(`revoke-${token}`)
    try {
      const { error } = await authClient.revokeSession({ token })
      if (error) {
        toast.error(error.message ?? "Could not revoke session")
        return
      }
      toast.success("Session revoked")
      setDevices((prev) => prev?.filter((d) => d.token !== token) ?? null)
    } finally {
      setBusy(null)
    }
  }

  const handleDownloadData = async () => {
    setBusy("export")
    try {
      const res = await fetch("/api/account/export")
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        toast.error(body.error ?? "Could not export data.")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "eldoria-data.json"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success("Download started.")
    } finally {
      setBusy(null)
    }
  }

  const handleDeleteAccount = async () => {
    setBusy("delete")
    try {
      const { error } = await authClient.deleteUser({ password: deleteConfirm })
      if (error) {
        toast.error(error.message ?? "Could not delete account — check your password.")
        return
      }
      toast.success("Account deleted. Farewell, adventurer.")
      router.push("/")
      router.refresh()
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <TermsReacceptDialog
        open={legalStatus === "required" && !legalResolved}
        onResolved={() => setLegalResolved(true)}
      />
    <div className="space-y-4">
      <PrimaryAction href={talePrimaryHref}>{talePrimaryLabel}</PrimaryAction>
      <section className="panel-ornate p-5 min-w-0 overflow-x-hidden reveal reveal-3">
        <CampaignStatsSummary stats={stats} />
      </section>

      <section className="panel-ornate p-5 min-w-0 overflow-x-hidden reveal reveal-3">
        <MilestonesStrip milestones={milestones} />
      </section>

      {/* Manage subscription */}
      <section className="panel-ornate p-5 reveal reveal-3">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="size-4 text-primary" />
          <h2 className="font-display text-sm tracking-wide">Manage subscription</h2>
        </div>

        {plan ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <p className="text-lg font-display text-gilt">{plan.name}</p>
              <p className="text-sm text-muted-foreground">
                {accountPlanPriceLabel({
                  priceUsd: plan.priceUsd,
                  annualPriceUsd: plan.annualPriceUsd,
                  interval: billingInterval,
                })}
              </p>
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
                <span>{quota.window === "day" ? "AI turns today" : "AI turns this month"}</span>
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
              {quota.credits > 0 && (
                <p className="text-xs text-muted-foreground">{quota.credits} banked turns, used after this allowance.</p>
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
              {quota.limit ? ` of ${quota.limit}` : ""} AI turns used today.
              {quota.credits > 0 ? ` ${quota.credits} banked turns are waiting.` : ""}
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

      <section className="panel-ornate p-5 reveal reveal-3">
        <div className="flex items-center gap-2 mb-2">
          <Gem className="size-4 text-primary" aria-hidden />
          <h2 className="font-display text-sm tracking-wide">Keepsakes</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
          Cosmetic portrait, journal, and hero accents. Owned packs appear on your hero in the Items bag while you
          play.
        </p>
        <Button asChild variant="outline" size="sm" className="min-h-11 w-full btn-rune border-0">
          <Link href="/pricing#keepsakes">Browse keepsake packs</Link>
        </Button>
      </section>

      <InviteFriendCard variant="account" />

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

      {/* Identity: email + age attestation */}
      <section className="panel-ornate p-5 reveal reveal-4">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <UserRound className="size-4 text-primary" />
            <h2 className="font-display text-sm tracking-wide">Identity</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-primary"
            onClick={() => setShowEmailForm((s) => !s)}
          >
            {showEmailForm ? "Close" : "Change email"}
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">
          {email}{" "}
          {emailVerified ? (
            <span className="text-accent text-xs">verified</span>
          ) : (
            <span className="text-muted-foreground/70 text-xs italic">unverified</span>
          )}
        </p>

        {!emailVerified ? (
          <div className="space-y-2 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 btn-rune border-0"
              disabled={busy !== null || verifyCooldown > 0}
              onClick={() => void handleResendVerification()}
            >
              {busy === "verify" ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {verifyCooldown > 0
                ? `Resend available in ${verifyCooldown}s`
                : "Resend verification email"}
            </Button>
            {verifyMessage ? (
              <p
                className={
                  verifyMessage.kind === "error" ? "text-sm text-destructive" : "text-sm text-accent"
                }
                role={verifyMessage.kind === "error" ? "alert" : "status"}
              >
                {verifyMessage.text}
              </p>
            ) : null}
          </div>
        ) : null}

        {showEmailForm && (
          <form onSubmit={handleChangeEmail} className="space-y-3 pt-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-email" className="eyebrow">New email</Label>
              <Input
                id="new-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new@example.com"
                autoComplete="email"
                className="h-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20"
              />
            </div>
            <Button type="submit" size="sm" className="btn-ember border-0" disabled={busy !== null}>
              {busy === "email" ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : null}
              Request change
            </Button>
          </form>
        )}

        <div className="divider-ornate my-4 opacity-40" />

        <div className="flex items-center gap-2 mb-1">
          <Cake className="size-4 text-primary" />
          <h3 className="font-display text-sm tracking-wide">Age verification</h3>
        </div>
        {dobSet ? (
          <p className="text-sm text-muted-foreground">
            Date of birth on file —{" "}
            {adult ? (
              <span className="text-accent">mature content available</span>
            ) : (
              <span>mature content locked (18+)</span>
            )}
          </p>
        ) : (
          <form onSubmit={handleSetDob} className="space-y-3 pt-1">
            <p className="text-xs text-muted-foreground">
              Mature content requires an attested date of birth showing you are 18 or older. This can only be set once.
            </p>
            <div className="flex gap-2 items-end">
              <div className="space-y-1.5 flex-1">
                <Label htmlFor="dob" className="eyebrow">Date of birth</Label>
                <Input
                  id="dob"
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                  className="h-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20"
                />
              </div>
              <Button type="submit" size="sm" className="btn-ember border-0 h-10" disabled={busy !== null || !dob}>
                {busy === "dob" ? <Loader2 className="size-3.5 animate-spin" /> : "Save"}
              </Button>
            </div>
          </form>
        )}

        {adult ? (
          <>
            <div className="divider-ornate my-4 opacity-40" />
            <MatureOptInControl enabled={matureEnabled} adult={adult} />
          </>
        ) : null}
      </section>

      {/* Devices / sessions */}
      <section className="panel-ornate p-5 reveal reveal-5">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <MonitorSmartphone className="size-4 text-primary" />
            <h2 className="font-display text-sm tracking-wide">Devices</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-primary"
            onClick={loadDevices}
            disabled={busy === "devices"}
          >
            {busy === "devices" ? <Loader2 className="size-3.5 animate-spin" /> : devices ? "Refresh" : "Show sessions"}
          </Button>
        </div>

        {devices && (
          <ul className="space-y-2 pt-2">
            {devices.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-muted-foreground">
                    {d.userAgent?.slice(0, 60) || "Unknown device"}
                  </p>
                  <p className="text-xs text-muted-foreground/60">
                    {d.ipAddress || "ip unknown"} · since {new Date(d.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/10 bg-transparent"
                  onClick={() => revokeDevice(d.token)}
                  disabled={busy !== null}
                >
                  {busy === `revoke-${d.token}` ? <Loader2 className="size-3 animate-spin" /> : "Revoke"}
                </Button>
              </li>
            ))}
            {devices.length === 0 && (
              <li className="text-sm text-muted-foreground italic">No active sessions found.</li>
            )}
          </ul>
        )}
      </section>

      {/* Danger zone */}
      <section className="panel-ornate p-5 reveal reveal-6 border border-destructive/20">
        <div className="flex items-center gap-2 mb-2">
          <Skull className="size-4 text-destructive" />
          <h2 className="font-display text-sm tracking-wide text-destructive">Danger Zone</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Deleting your account permanently removes your games, characters, and inventory. Active
          subscriptions should be cancelled first.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 border-primary/30"
            disabled={busy !== null}
            onClick={handleDownloadData}
          >
            {busy === "export" ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : null}
            Download my data
          </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="min-h-11 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive bg-transparent"
              disabled={busy !== null}
            >
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="panel-ornate border-0">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display">Delete your account forever?</AlertDialogTitle>
              <AlertDialogDescription>
                This cannot be undone. All games, characters, and inventory tied to this account
                will be erased. Enter your password to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="px-1">
              <Input
                type="password"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                className="h-10 bg-[oklch(0.13_0.012_55/0.8)] border-primary/20"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={handleDeleteAccount}
                disabled={deleteConfirm.length === 0}
              >
                {busy === "delete" ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : null}
                Delete forever
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </div>
      </section>

      {/* Sign out */}
      <div className="reveal reveal-6">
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
    </>
  )
}
