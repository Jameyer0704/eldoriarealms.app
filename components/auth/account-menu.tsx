"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth-client"
import { UserCircle, LogIn } from "lucide-react"

/** Lobby header account entry point: account link when signed in, log-in otherwise. */
export function AccountMenu() {
  const { data: session, isPending } = useSession()

  if (isPending) return null

  if (session?.user) {
    return (
      <Button
        asChild
        variant="outline"
        className="h-11 min-h-11 shrink-0 bg-background px-3 border-primary/30 hover:bg-background/90 hover:border-primary/60"
      >
        <Link href="/account">
          <UserCircle className="size-3.5 mr-1.5" />
          {session.user.name?.split(" ")[0] || "Account"}
        </Link>
      </Button>
    )
  }

  return (
    <Button
      asChild
      variant="outline"
      className="h-11 min-h-11 shrink-0 bg-background px-3 border-primary/30 hover:bg-background/90 hover:border-primary/60"
    >
      <Link href="/login">
        <LogIn className="size-3.5 mr-1.5" />
        Log in
      </Link>
    </Button>
  )
}