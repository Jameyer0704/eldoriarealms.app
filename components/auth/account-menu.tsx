"use client"

import Link from "next/link"
import { useSession } from "@/lib/auth-client"

/** Lobby header account entry point: account link when signed in, log-in otherwise. */
export function AccountMenu() {
  const { data: session, isPending } = useSession()

  if (isPending) return null

  if (session?.user) {
    const label = session.user.name?.split(" ")[0] || "Account"
    return (
      <Link
        href="/account"
        className="inline-flex min-h-11 max-w-[9rem] items-center truncate px-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {label}
      </Link>
    )
  }

  return (
    <Link
      href="/login"
      className="inline-flex min-h-11 items-center px-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      Log in
    </Link>
  )
}
