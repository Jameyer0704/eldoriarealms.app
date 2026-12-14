import Image from "next/image"
import Link from "next/link"
import { PublicShell } from "@/components/marketing/public-shell"
import { serializeJsonLd } from "@/lib/seo/json-ld"
import { getRelatedContentForPlay } from "@/lib/seo/related-links"
import { playLandingBySlug } from "@/lib/seo/play-landings"
import type { PlayBodySection, PlayLandingPage } from "@/lib/seo/play-landings"
import { RelatedGuides } from "@/components/marketing/related-guides"
import { PrimaryAction } from "@/components/ui/primary-action"
import { signupRedirect } from "@/lib/auth-return-path"

export function PlayLanding({
  slug,
  heading,
  lede,
  points,
  sections,
  heroImage,
  relatedSlugs,
  faqs,
  jsonLd,
  scenarioId,
  signedIn,
  primaryCtaLabel,
  footerTagline,
}: {
  slug: string
  heading: string
  lede: string
  points: readonly string[]
  sections?: readonly PlayBodySection[]
  heroImage?: PlayLandingPage["heroImage"]
  relatedSlugs?: readonly string[]
  faqs: readonly { question: string; answer: string }[]
  jsonLd: readonly Record<string, unknown>[]
  scenarioId: string
  signedIn: boolean
  primaryCtaLabel?: string
  footerTagline?: string
}) {
  const playPath = `/?scenario=${scenarioId}`
  const primaryHref = signedIn ? playPath : signupRedirect(playPath)
  const primaryLabel = primaryCtaLabel ?? "Play this tale"
  const organic = Boolean(sections?.length)
  const kicker = organic ? "Start your story free in the browser" : "Play free in the browser"

  const relatedPlayLinks = (relatedSlugs ?? [])
    .map((s) => playLandingBySlug(s))
    .filter((p): p is PlayLandingPage => p != null)

  return (
    <PublicShell
      title={heading}
      kicker={kicker}
      primaryHref={primaryHref}
      primaryLabel={primaryLabel}
      footerTagline={footerTagline}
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
      {heroImage ? (
        <div className="relative aspect-[16/9] w-full min-w-0 overflow-hidden rounded-xl border border-border bg-muted/30">
          <Image
            src={heroImage.src}
            alt={heroImage.alt}
            fill
            sizes="(max-width: 430px) 100vw, 42rem"
            className="object-cover"
            priority={false}
          />
        </div>
      ) : null}
      <p className="text-base leading-relaxed text-foreground/90 break-words">{lede}</p>
      <ul className="list-disc space-y-2 pl-5 text-base text-muted-foreground">
        {points.map((point) => (
          <li key={point} className="break-words">
            {point}
          </li>
        ))}
      </ul>
      {sections?.map((section) => (
        <section key={section.heading ?? section.paragraphs[0]} className="min-w-0 space-y-3">
          {section.heading ? (
            <h2 className="font-display text-xl font-semibold tracking-wide break-words">{section.heading}</h2>
          ) : null}
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} className="text-base leading-relaxed text-foreground/90 break-words">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
      {organic ? (
        <nav aria-label="Start playing" className="min-w-0 space-y-3 rounded-xl border border-border bg-card/40 p-4">
          <p className="text-base font-medium text-foreground break-words">Ready to roll?</p>
          <MotionSafeLinks signedIn={signedIn} playPath={playPath} primaryLabel={primaryLabel} />
        </nav>
      ) : null}
      <div className="min-w-0 divide-y divide-border/60">
        {faqs.map((faq) => (
          <details key={faq.question} className="min-w-0">
            <summary className="flex min-h-11 cursor-pointer items-center text-base break-words">
              {faq.question}
            </summary>
            <p className="pb-3 text-base text-muted-foreground break-words">{faq.answer}</p>
          </details>
        ))}
      </div>
      {organic && relatedPlayLinks.length > 0 ? (
        <section className="min-w-0 space-y-3">
          <h2 className="font-display text-lg tracking-wide break-words">More ways to play</h2>
          <ul className="space-y-2">
            {relatedPlayLinks.map((page) => (
              <li key={page.slug}>
                <Link
                  href={page.path}
                  className="inline-flex min-h-11 items-center text-base text-primary hover:underline break-words"
                >
                  {page.heading}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/pricing"
                className="inline-flex min-h-11 items-center text-base text-primary hover:underline"
              >
                Plans and pricing
              </Link>
            </li>
            <li>
              <Link
                href={signupRedirect(playPath)}
                className="inline-flex min-h-11 items-center text-base text-primary hover:underline"
              >
                Sign up free
              </Link>
            </li>
          </ul>
        </section>
      ) : null}
      {organic ? <PrimaryAction href={primaryHref}>{primaryLabel}</PrimaryAction> : null}
      <RelatedGuides content={getRelatedContentForPlay(slug)} />
    </PublicShell>
  )
}

function MotionSafeLinks({
  signedIn,
  playPath,
  primaryLabel,
}: {
  signedIn: boolean
  playPath: string
  primaryLabel: string
}) {
  const href = signedIn ? playPath : signupRedirect(playPath)
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <PrimaryAction href={href}>{primaryLabel}</PrimaryAction>
      <Link
        href="/pricing"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border px-4 text-base font-medium hover:bg-muted/40 sm:w-auto"
      >
        View pricing
      </Link>
    </div>
  )
}