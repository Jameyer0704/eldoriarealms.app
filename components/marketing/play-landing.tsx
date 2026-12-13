import Link from "next/link"
import { PublicShell } from "@/components/marketing/public-shell"
import { serializeJsonLd } from "@/lib/seo/json-ld"
import { getRelatedContentForPlay } from "@/lib/seo/related-links"
import { RelatedGuides } from "@/components/marketing/related-guides"

export function PlayLanding({
  slug,
  heading,
  lede,
  points,
  faqs,
  jsonLd,
  playHref,
  playLabel,
}: {
  slug: string
  heading: string
  lede: string
  points: readonly string[]
  faqs: readonly { question: string; answer: string }[]
  jsonLd: readonly Record<string, unknown>[]
  playHref: string
  playLabel: string
}) {
  return (
    <PublicShell
      title={heading}
      kicker="Play free in the browser"
      playHref={playHref}
      playLabel={playLabel}
      playClassName="min-h-12"
    >
      {jsonLd.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(block) }}
        />
      ))}
      <nav aria-label="Breadcrumb" className="min-w-0">
        <Link
          href="/guides"
          className="inline-flex min-h-11 items-center break-words text-primary hover:underline"
        >
          Guides
        </Link>
      </nav>
      <p className="text-base text-foreground/90 leading-relaxed">{lede}</p>
      <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <div className="min-w-0 divide-y divide-border/60">
        {faqs.map((faq) => (
          <details key={faq.question} className="min-w-0">
            <summary className="flex min-h-11 cursor-pointer items-center text-base">
              {faq.question}
            </summary>
            <p className="pb-3 text-base text-muted-foreground">{faq.answer}</p>
          </details>
        ))}
      </div>
      <RelatedGuides content={getRelatedContentForPlay(slug)} />
    </PublicShell>
  )
}