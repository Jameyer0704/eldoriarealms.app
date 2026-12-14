"use client"

import Link from "next/link"
import { WORLD_REALMS } from "@/lib/seo/world-realms"

const FEATURED = WORLD_REALMS.slice(0, 6)

function Crest({ kind }: { kind: "memory" | "bond" | "world" }) {
  const path =
    kind === "memory"
      ? "M12 5c-4 0-7 3-7 7 0 5 7 9 7 9s7-4 7-9c0-4-3-7-7-7z"
      : kind === "bond"
        ? "M12 19s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
        : "M12 3l2.2 6.4H21l-5.4 4 2 6.4L12 16.2 6.4 19.8l2-6.4L3 9.4h6.8L12 3z"
  return (
    <svg viewBox="0 0 24 24" className="size-8 text-primary" aria-hidden>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

const BEATS = [
  {
    kind: "memory" as const,
    title: "A story that remembers you",
    body: "Your name, your promises, and the choices you already made stay with the tale.",
  },
  {
    kind: "bond" as const,
    title: "Companions who fall for you",
    body: "Trust changes. A quiet bond word tells you where you stand, without a score on the page.",
  },
  {
    kind: "world" as const,
    title: "Worlds to explore",
    body: "Flooded courts, winter keeps, and border roads. Each one can become the tale you play.",
  },
]

const STEPS = [
  { n: "1", title: "Open an account", body: "Your tale stays with you, on this phone or the next." },
  { n: "2", title: "Choose a realm", body: "Start from a court, a keep, or a road. Bring a name." },
  { n: "3", title: "Make the choice", body: "Risk, heart, or wit. The next page shows what it cost." },
]

export function HomeExpanse({
  playHref,
}: {
  playHref: (scenarioId: string) => string
}) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-16 overflow-x-hidden py-12 md:py-16">
      <section aria-labelledby="why-eldoria" className="space-y-6">
        <h2 id="why-eldoria" className="font-display text-3xl">
          What the court keeps
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {BEATS.map((beat) => (
            <li key={beat.title} className="min-w-0 rounded-2xl border border-border bg-card p-5">
              <Crest kind={beat.kind} />
              <h3 className="mt-4 font-display text-xl break-words">{beat.title}</h3>
              <p className="mt-2 text-base text-muted-foreground break-words">{beat.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured-tales" className="space-y-6">
        <div className="max-w-xl space-y-2">
          <h2 id="featured-tales" className="font-display text-3xl">
            Tales to begin
          </h2>
          <p className="text-base text-muted-foreground break-words">
            Six places. Each card opens that story. A free account keeps it.
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED.map((realm) => (
            <li key={realm.slug} className="min-w-0">
              <Link
                href={playHref(realm.scenarioId)}
                className="flex h-full min-h-11 min-w-0 flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <p className="text-base text-primary break-words">{realm.kicker}</p>
                <h3 className="mt-2 font-display text-2xl break-words">{realm.title}</h3>
                <p className="mt-3 text-base text-muted-foreground break-words">
                  With {realm.companion.name}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-it-works" className="space-y-6">
        <h2 id="how-it-works" className="font-display text-3xl">
          How a chapter starts
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="min-w-0 rounded-2xl border border-border p-5">
              <p className="font-display text-3xl text-primary">{step.n}</p>
              <h3 className="mt-2 font-display text-xl break-words">{step.title}</h3>
              <p className="mt-2 text-base text-muted-foreground break-words">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
