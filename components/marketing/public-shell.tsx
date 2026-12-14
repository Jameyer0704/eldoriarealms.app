import type React from "react"
import { SiteFooter } from "@/components/legal/site-footer"
import { PageFrame } from "@/components/ui/page-frame"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"

export function PublicShell({
  title,
  kicker,
  children,
  primaryHref,
  primaryLabel,
}: {
  title: string
  kicker: string
  children: React.ReactNode
  primaryHref?: string
  primaryLabel?: string
}) {
  return (
    <PageFrame width="prose">
      <div className="min-w-0 max-w-full space-y-6 overflow-x-hidden">
        <QuietLink href="/">Back to Eldoria</QuietLink>
        <header className="min-w-0 space-y-2">
          <p className="text-base text-muted-foreground">{kicker}</p>
          <h1 className="font-display text-3xl font-semibold tracking-wide break-words">{title}</h1>
        </header>
        {children}
        {primaryHref && primaryLabel ? (
          <PrimaryAction href={primaryHref}>{primaryLabel}</PrimaryAction>
        ) : null}
        <SiteFooter />
      </div>
    </PageFrame>
  )
}