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
  hidePageHeader,
  footerMobileExpanded,
  footerTagline,
}: {
  title: string
  kicker: string
  children: React.ReactNode
  primaryHref?: string
  primaryLabel?: string
  hidePageHeader?: boolean
  footerMobileExpanded?: boolean
  /** Shown above the site footer (e.g. product credit). */
  footerTagline?: string
}) {
  return (
    <PageFrame width={title === "Realms" ? "page" : "prose"}>
      <div className="min-w-0 max-w-full space-y-6 overflow-x-hidden">
        <QuietLink href="/"><span aria-hidden className="mr-2 size-8 bg-[url(/tide-seal.svg)] bg-contain bg-no-repeat" />Back to Eldoria</QuietLink>
        {!hidePageHeader ? (
          <header className="min-w-0 space-y-2 border-b border-primary/35 pb-5">
            <p className="text-sm text-primary tracking-widest uppercase">{kicker}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight break-words">{title}</h1>
          </header>
        ) : null}
        {children}
        {primaryHref && primaryLabel ? (
          <PrimaryAction href={primaryHref}>{primaryLabel}</PrimaryAction>
        ) : null}
        {footerTagline ? (
          <p className="text-sm text-muted-foreground break-words pt-2 border-t border-border/60">
            {footerTagline}
          </p>
        ) : null}
        <SiteFooter mobileExpanded={footerMobileExpanded} />
      </div>
    </PageFrame>
  )
}