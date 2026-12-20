import { SiteFooter } from "@/components/legal/site-footer"
import { PageFrame } from "@/components/ui/page-frame"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"
import { faqGuide } from "@/lib/seo/faq-data"
import { breadcrumbListJsonLd, faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { signupRedirect } from "@/lib/auth-return-path"
import Link from "next/link"
import { ChevronDown } from "lucide-react"

export const metadata = publicPageMetadata({
  title: "FAQ — Eldoria",
  path: "/faq",
  description: "How to play Eldoria on iPhone, share a co-op story, and use free daily turns.",
})

export default function FaqPage() {
  const origin = siteOriginFromEnv()
  const categories = faqGuide()
  const entries = categories.flatMap((category) => category.entries)

  return (
    <PageFrame width="prose">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqPageJsonLd(entries)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbListJsonLd({
              origin,
              crumbs: [
                { name: "Eldoria", path: "/" },
                { name: "FAQ", path: "/faq" },
              ],
            }),
          ),
        }}
      />

      <QuietLink href="/">Back to Eldoria</QuietLink>

      <header className="mt-4 min-w-0 space-y-3">
        <h1 className="font-display text-2xl tracking-wide">FAQ</h1>
        <p className="text-base text-muted-foreground break-words">
          Quick answers about playing Eldoria on your phone, sharing a table, and using turns.
        </p>
      </header>

      <nav aria-label="FAQ sections" className="mt-6 flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`#${category.id}`}
            className="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-base break-words"
          >
            {category.title}
          </Link>
        ))}
      </nav>

      <div className="mt-8 min-w-0 space-y-8">
        {categories.map((category) => (
          <section key={category.id} id={category.id} className="min-w-0 max-w-full space-y-1">
            <h2 className="font-display text-lg tracking-wide break-words">{category.title}</h2>
            {category.entries.map((entry) => (
              <details key={entry.id} className="group border-b border-border/60">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-base break-words [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0">{entry.question}</span>
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="break-words pb-3 text-base text-muted-foreground">{entry.answer}</p>
              </details>
            ))}
          </section>
        ))}
      </div>

      <div className="mt-10 min-w-0 space-y-3">
        <PrimaryAction href="/">Play Eldoria</PrimaryAction>
        <QuietLink href="/pricing">See plans</QuietLink>
      </div>

      <SiteFooter />
    </PageFrame>
  )
}