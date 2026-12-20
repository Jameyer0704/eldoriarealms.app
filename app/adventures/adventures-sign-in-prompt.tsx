import Link from "next/link"
import { authSwitchHref } from "@/lib/auth-return-path"
import { PageFrame } from "@/components/ui/page-frame"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"

const RETURN_PATH = "/adventures"

export function AdventuresSignInPrompt() {
  return (
    <PageFrame width="page">
      <div className="mx-auto min-w-0 max-w-xl space-y-6 pb-[max(1.5rem,calc(1.5rem+var(--eldoria-cookie-banner-height,0px)+env(safe-area-inset-bottom)))]">
        <QuietLink href="/">Lobby</QuietLink>
        <header className="space-y-3">
          <h1 className="font-display text-3xl text-balance">Create an account to start your adventure</h1>
          <p className="text-base text-muted-foreground">
            My Adventures saves your tales across devices. Sign up or log in to open your library.
          </p>
        </header>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <PrimaryAction href={authSwitchHref("signup", RETURN_PATH)}>Sign up</PrimaryAction>
          <Link
            href={authSwitchHref("login", RETURN_PATH)}
            className="inline-flex min-h-11 items-center justify-center text-base font-medium text-primary underline underline-offset-4"
          >
            Log in
          </Link>
        </div>
      </div>
    </PageFrame>
  )
}