import Link from "next/link"
import type { WorldRealm } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd, creativeWorkJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { getRelatedContentForWorld } from "@/lib/seo/related-links"
import { RelatedGuides } from "@/components/marketing/related-guides"

export function RealmArticle({ realm, origin }: { realm: WorldRealm; origin: string }) {
  const path = `/world/${realm.slug}`
  const graph = [
    creativeWorkJsonLd({
      origin,
      path,
      name: realm.title,
      description: realm.summary,
    }),
    breadcrumbJsonLd({
      origin,
      slug: realm.slug,
      title: realm.title,
      hub: { name: "Worlds", path: "/worlds" },
    }),
  ]
  return (
    <article className="min-w-0 space-y-6 text-sm leading-relaxed text-muted-foreground">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <nav aria-label="Breadcrumb" className="min-w-0">
        <Link
          href="/worlds"
          className="inline-flex min-h-11 items-center text-primary hover:underline break-words"
        >
          Worlds
        </Link>
      </nav>
      <p className="text-base text-foreground/90 break-words">{realm.summary}</p>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">History</h2>
        {realm.history.map((para) => (
          <p key={para.slice(0, 48)} className="break-words">
            {para}
          </p>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">Factions</h2>
        <ul className="space-y-3">
          {realm.factions.map((faction) => (
            <li key={faction.name} className="min-w-0">
              {faction.href ? (
                <Link
                  href={faction.href}
                  className="inline-flex min-h-11 items-center text-primary hover:underline break-words"
                >
                  {faction.name}
                </Link>
              ) : (
                <p className="font-medium text-foreground break-words">{faction.name}</p>
              )}
              <p className="break-words">{faction.want}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">Landmarks</h2>
        <ul className="space-y-3">
          {realm.landmarks.map((landmark) => (
            <li key={landmark.name} className="min-w-0">
              <p className="font-medium text-foreground break-words">{landmark.name}</p>
              <p className="break-words">{landmark.detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg text-gilt break-words">Companions</h2>
        <Link
          href={`/world/${realm.companion.id}`}
          className="inline-flex min-h-11 items-center text-primary hover:underline break-words"
        >
          {realm.companion.name}
        </Link>
        <p className="break-words">{realm.companion.role}</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg text-gilt break-words">Continue the tale</h2>
        <ul className="flex flex-col">
          {realm.related.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center text-primary hover:underline break-words"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <RelatedGuides content={getRelatedContentForWorld(realm.slug)} />
    </article>
  )
}