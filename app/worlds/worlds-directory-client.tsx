"use client"

import Link from "next/link"
import { useState } from "react"
import type { WorldDirectoryCard, WorldDirectoryFilter } from "@/lib/seo/worlds-directory"
import { filterWorldDirectory } from "@/lib/seo/worlds-directory"
import { cn } from "@/lib/utils"
import { signupRedirect } from "@/lib/auth-return-path"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"

function resolvePlayHref(card: WorldDirectoryCard, signedIn: boolean): string {
  return signedIn ? card.playHref : signupRedirect(card.playHref)
}

export function WorldsDirectoryClient({
  cards,
  filters,
  signedIn,
}: {
  cards: readonly WorldDirectoryCard[]
  filters: readonly WorldDirectoryFilter[]
  signedIn: boolean
}) {
  const [active, setActive] = useState("all")
  const visible = filterWorldDirectory(cards, active)

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex flex-wrap gap-2 min-w-0" role="group" aria-label="Realm vibe">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={active === filter.id}
            className={cn(
              "min-h-11 px-3 text-base rounded-full border break-words",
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
          <p className="text-base text-muted-foreground break-words">No realms in this row.</p>
        ) : (
          visible.map((card, index) => (
            <article key={card.slug} className="min-w-0 max-w-full overflow-x-hidden space-y-1">
              <h2 className="font-display text-lg text-gilt break-words">{card.title}</h2>
              <p className="text-xs text-muted-foreground break-words">{card.kicker}</p>
              <p className="text-base text-muted-foreground break-words">{card.summary}</p>
              <div className="flex min-w-0 max-w-full flex-col gap-1">
                {index === 0 && active === "all" ? (
                  <PrimaryAction href={resolvePlayHref(card, signedIn)}>Play this tale</PrimaryAction>
                ) : null}
                <QuietLink href={card.chronicleHref}>Read chronicle</QuietLink>
                {index === 0 && active === "all" ? null : (
                  <QuietLink href={resolvePlayHref(card, signedIn)}>{card.playLabel}</QuietLink>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      <div className="flex min-w-0 flex-wrap gap-2 pt-2">
        <QuietLink href="/faq">Questions</QuietLink>
        <QuietLink href="/pricing">Pricing</QuietLink>
      </div>
    </div>
  )
}