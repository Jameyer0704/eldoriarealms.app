import Link from "next/link"
import { PublicShell } from "@/components/marketing/public-shell"
import { serializeJsonLd } from "@/lib/seo/json-ld"
import { getRelatedContentForPlay } from "@/lib/seo/related-links"
import { RelatedGuides } from "@/components/marketing/related-guides"
import { signupRedirect } from "@/lib/auth-return-path"

export function PlayLanding({
  slug,
  heading,
  lede,
  points,
  faqs,
  jsonLd,
  scenarioId,
  signedIn,
}: {
  slug: string
  heading: string
  lede: string
  points: readonly string[]
  faqs: readonly { question: string; answer: string }[]
  jsonLd: readonly Record<string, unknown>[]
  scenarioId: string
  signedIn: boolean
}) {
  const playPath = `/?scenario=${scenarioId}`
  const primaryHref = signedIn ? playPath : signupRedirect(playPath)

  return (
    <PublicShell title={heading} kicker="Play free in the browser" primaryHref={primaryHref} primaryLabel="Play this tale">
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
      <p className="text-base leading-relaxed text-foreground/90 break-words">{lede}</p>
      <ul className="list-disc space-y-2 pl-5 text-base text-muted-foreground">
        {points.map((point) => (
          <li key={point} className="break-words">
            {point}
          </li>
        ))}
      </ul>
      <div className="min-w-0 divide-y divide-border/60">
        {faqs.map((faq) => (
          <details key={faq.question} className="min-w-0">
            <summary className="flex min-h-11 cursor-pointer items-center text-base break-words">{faq.question}</summary>
            <p className="pb-3 text-base text-muted-foreground break-words">{faq.answer}</p>
          </details>
        ))}
      </div>
      <RelatedGuides content={getRelatedContentForPlay(slug)} />
    </PublicShell>
  )
}