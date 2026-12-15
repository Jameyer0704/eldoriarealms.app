"use client"

import { ArrowRight, BookOpen, Castle, Compass, Crown, Flame, KeyRound, Lamp, Telescope, type LucideIcon } from "lucide-react"
import styles from "./atlas.module.css"
import { useState } from "react"
import type { WorldDirectoryCard, WorldDirectoryFilter } from "@/lib/seo/worlds-directory"
import { filterWorldDirectory } from "@/lib/seo/worlds-directory"
import { signupRedirect } from "@/lib/auth-return-path"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"

const sigils: Record<string, LucideIcon> = {
  "sunken-court": Crown,
  "ironspire-heist": KeyRound,
  "blackmere-castle": Castle,
  "starfall-academy": Telescope,
  "briarwood-mystery": Lamp,
  "ashen-frontier": Flame,
}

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
    <div className={`${styles.directory} overflow-x-hidden`}>
      <div className={`${styles.filters} flex flex-wrap`} role="group" aria-label="Realm vibe">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={active === filter.id}
            className="min-h-11"
            onClick={() => setActive(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {visible.length} {visible.length === 1 ? "realm" : "realms"} shown
      </p>
      {visible.length === 0 ? (
        <p className="py-6">No realms in this row.</p>
      ) : (
        visible.map((card, index) => {
          const Sigil = sigils[card.slug] ?? Compass
          const featured = index === 0 && active === "all"
          return (
            <article key={card.slug} className={styles.entry} aria-labelledby={card.slug}>
              <div className={styles.seal} aria-hidden>
                <Sigil size={23} strokeWidth={1.4} />
              </div>
              <div>
                <p className={styles.kicker}>{card.kicker}</p>
                <h2 id={card.slug}>{card.title}</h2>
              </div>
              <p className={styles.summary}>{card.summary}</p>
              <div className={styles.routes} data-featured={featured}>
                {featured && (
                  <PrimaryAction href={resolvePlayHref(card, signedIn)}>
                    Play this tale <ArrowRight size={17} aria-hidden />
                  </PrimaryAction>
                )}
                <QuietLink href={card.chronicleHref}>
                  <BookOpen size={16} aria-hidden /> Read chronicle
                  <span className="sr-only"> of {card.title}</span>
                </QuietLink>
                {!featured && <QuietLink href={resolvePlayHref(card, signedIn)}>{card.playLabel}</QuietLink>}
              </div>
            </article>
          )
        })
      )}
      <div className="flex flex-wrap justify-center gap-6 pt-4">
        <QuietLink href="/faq">Questions</QuietLink>
        <QuietLink href="/pricing">Pricing</QuietLink>
      </div>
    </div>
  )
}
