import Link from "next/link"
import type { RelatedContent } from "@/lib/seo/related-links"

export function RelatedGuides({ content }: { content: RelatedContent }) {
  const cards = [
    ...content.worlds.map((link) => ({ ...link, kicker: "Realm" })),
    ...content.plays.map((link) => ({ ...link, kicker: "Guide" })),
  ]
  return (
    <section className="min-w-0 max-w-full overflow-x-hidden space-y-3" aria-label="Explore More of Eldoria">
      <h2 className="font-display text-lg text-gilt break-words">Explore More of Eldoria</h2>
      <ul className="grid grid-cols-1 gap-3 min-w-0">
        {cards.map((card) => (
          <li key={card.href} className="min-w-0">
            <Link
              href={card.href}
              className="flex min-h-[44px] min-w-0 max-w-full flex-col justify-center gap-0.5 rounded-md border border-border px-3 py-2"
            >
              <span className="text-xs text-muted-foreground">{card.kicker}</span>
              <span className="text-base text-foreground break-words">{card.title}</span>
              <span className="text-sm text-muted-foreground break-words">{card.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/pricing"
        className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground underline break-words"
      >
        See plans
      </Link>
    </section>
  )
}