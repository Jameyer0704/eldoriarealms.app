"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"

interface AccountClientProps {
  userName: string
  hasSubscription: boolean
}

export function AccountClient({ userName, hasSubscription }: AccountClientProps) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  const handleCancel = async () => {
    setBusy("cancel")
    try {
      const { error } = await authClient.subscription.cancel({ returnUrl: "/account" })
      if (error) toast.error(error.message ?? "Could not open the billing portal")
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
    <div className="space-y-3">
      {hasSubscription && (
        <Button
          variant="outline"
          className="w-full"
          onClick={handleCancel}
          disabled={busy !== null}
        >
          {busy === "cancel" ? "Opening billing portal..." : "Manage / cancel subscription"}
        </Button>
      )}
      <Button
        variant="ghost"
        className="w-full text-muted-foreground"
        onClick={handleSignOut}
        disabled={busy !== null}
      >
        {busy === "signout" ? "Signing out..." : `Sign out${userName ? ` (${userName})` : ""}`}
      </Button>
    </div>
  )
}
