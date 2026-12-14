import Link from "next/link"
import type { LorePage } from "@/lib/world/lore-pages"

export function LoreArticle({
  page,
  jsonLd,
}: {
  page: LorePage
  jsonLd: Record<string, unknown>
}) {
  return (
    <article className="space-y-6 text-sm leading-relaxed text-muted-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-base text-foreground/90">{page.summary}</p>
      {page.body.map((para) => (
        <p key={para.slice(0, 40)}>{para}</p>
      ))}
      {page.places && page.places.length > 0 ? (
        <section>
          <h2 className="font-display text-base text-foreground mb-3">Places</h2>
          <div className="space-y-3">
            {page.places.map((place) => (
              <div key={place.name}>
                <p className="text-base text-foreground">{place.name}</p>
                <p className="text-sm text-muted-foreground">{place.mood}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <div>
        <h2 className="font-display text-sm text-gilt mb-2">Explore further</h2>
        <ul className="flex flex-col gap-1">
          {page.related.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-flex items-center min-h-11 text-primary hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}