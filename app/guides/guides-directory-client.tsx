"use client"

import Link from "next/link"
import { useState } from "react"
import type { GuideDirectoryCard, GuideDirectoryFilter } from "@/lib/seo/guides-directory"
import { filterGuideDirectory } from "@/lib/seo/guides-directory"
import { cn } from "@/lib/utils"
import { signupRedirect } from "@/lib/auth-return-path"
import { QuietLink } from "@/components/ui/quiet-link"
import { PrimaryAction } from "@/components/ui/primary-action"

function resolvePlayHref(card: GuideDirectoryCard, signedIn: boolean): string {
  return signedIn ? card.playHref : signupRedirect(card.playHref)
}

export function GuidesDirectoryClient({
  cards,
  filters,
  signedIn,
}: {
  cards: readonly GuideDirectoryCard[]
  filters: readonly GuideDirectoryFilter[]
  signedIn: boolean
}) {
  const [active, setActive] = useState("all")
  const visible = filterGuideDirectory(cards, active)

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex flex-wrap gap-2 min-w-0" role="group" aria-label="Playstyle">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={active === filter.id}
            className={cn(
              "min-h-11 break-words rounded-full border px-3 text-base",
              active === filter.id ? "border-primary bg-primary/10" : "border-border",
            )}
            onClick={() => setActive(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="min-w-0 space-y-4">
        {visible.length === 0 ? (
          <p className="break-words text-base text-muted-foreground">No guides in this row.</p>
        ) : (
          visible.map((card, index) => (
            <article key={card.slug} className="min-w-0 max-w-full space-y-1 overflow-x-hidden">
              <h2 className="break-words font-display text-lg">{card.title}</h2>
              <p className="break-words text-base text-muted-foreground">{card.summary}</p>
              <div className="flex min-w-0 max-w-full flex-col">
                {index === 0 ? (
                  <PrimaryAction href={resolvePlayHref(card, signedIn)}>Play this tale</PrimaryAction>
                ) : (
                  <QuietLink href={resolvePlayHref(card, signedIn)}>{card.playLabel}</QuietLink>
                )}
                <Link
                  href={card.guideHref}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-muted-foreground hover:text-foreground hover:underline"
                >
                  Read guide
                </Link>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="flex min-w-0 flex-wrap gap-2 pt-2">
        <QuietLink href="/worlds">Worlds</QuietLink>
        <QuietLink href="/faq">FAQ</QuietLink>
        <QuietLink href="/pricing">Pricing</QuietLink>
      </div>
    </div>
  )
}