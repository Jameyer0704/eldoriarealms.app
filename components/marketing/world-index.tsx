import Link from "next/link"
import type { LorePage } from "@/lib/world/lore-pages"
import { STARTER_SCENARIOS } from "@/lib/game/starter-scenarios"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { signupRedirect } from "@/lib/auth-return-path"

function Section({
  title,
  pages,
}: {
  title: string
  pages: LorePage[]
}) {
  if (pages.length === 0) return null
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg text-gilt">{title}</h2>
      <ul className="space-y-2">
        {pages.map((page) => (
          <li key={page.slug}>
            <Link
              href={`/world/${page.slug}`}
              className="flex flex-col min-h-11 py-2 gap-0.5 hover:text-primary transition-colors"
            >
              <span className="font-medium">{page.title}</span>
              <span className="text-sm text-muted-foreground">{page.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function WorldIndex({ pages }: { pages: LorePage[] }) {
  const mystery = pages.find((p) => p.kind === "mystery")
  const regions = pages.filter((p) => p.kind === "region")
  const factions = pages.filter((p) => p.kind === "faction")
  const companions = pages.filter((p) => p.kind === "companion")

  return (
    <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
      <p>
        Seven realms, five factions, and ten companions share one mystery: the Hollow Crown. Read a
        page, then play the story free in your browser.
      </p>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt">Chronicles</h2>
        <p className="break-words">Six starter tales have a longer chronicle.</p>
        <ul className="space-y-2">
          {WORLD_REALMS.map((realm) => (
            <li key={realm.slug}>
              <Link
                href={`/world/${realm.slug}`}
                className="flex min-h-11 min-w-0 flex-col gap-0.5 py-2 hover:text-primary transition-colors"
              >
                <span className="font-medium break-words">{realm.title}</span>
                <span className="text-sm text-muted-foreground break-words">{realm.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt">Play a scenario</h2>
        <ul className="space-y-2">
          {STARTER_SCENARIOS.map((scenario) => (
            <li key={scenario.id}>
              <Link
                href={signupRedirect(`/?scenario=${scenario.id}`)}
                className="flex flex-col min-h-11 py-2 gap-0.5 hover:text-primary transition-colors"
              >
                <span className="font-medium">{scenario.title}</span>
                <span className="text-sm text-muted-foreground">{scenario.tagline}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {mystery && (
        <section>
          <Link
            href={`/world/${mystery.slug}`}
            className="inline-flex items-center min-h-11 font-display text-base text-primary hover:underline"
          >
            The Hollow Crown
          </Link>
        </section>
      )}
      <Section title="Realms" pages={regions} />
      <Section title="Factions" pages={factions} />
      <Section title="Companions" pages={companions} />
    </div>
  )
}