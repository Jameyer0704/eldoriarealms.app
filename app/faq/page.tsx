import Link from "next/link"
import { SiteFooter } from "@/components/legal/site-footer"
import { faqGuide } from "@/lib/seo/faq-data"
import { breadcrumbListJsonLd, faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"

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
    <div className="min-h-dvh overflow-x-hidden bg-background">
      <div className="mx-auto max-w-2xl min-w-0 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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

        <header className="space-y-3">
          <h1 className="font-display text-2xl tracking-wide">FAQ</h1>
          <p className="text-base text-muted-foreground">
            Quick answers about playing Eldoria on your phone, sharing a table, and using turns.
          </p>
        </header>

        <nav aria-label="FAQ sections" className="mt-6 flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`#${category.id}`}
              className="inline-flex min-h-[44px] items-center rounded-full border border-border px-3 text-base"
            >
              {category.title}
            </Link>
          ))}
        </nav>

        <div className="mt-8 space-y-8">
          {categories.map((category) => (
            <section key={category.id} id={category.id} className="min-w-0 max-w-full space-y-1">
              <h2 className="font-display text-lg tracking-wide">{category.title}</h2>
              {category.entries.map((entry) => (
                <details key={entry.id} className="border-b border-border/60">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center text-base [&::-webkit-details-marker]:hidden">
                    {entry.question}
                  </summary>
                  <p className="break-words pb-3 text-base text-muted-foreground">{entry.answer}</p>
                </details>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-10 flex min-w-0 flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-primary/30 bg-primary/10 px-4 text-base text-primary sm:w-auto"
          >
            Play free
          </Link>
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-border px-4 text-base sm:w-auto"
          >
            See plans
          </Link>
        </div>

        <SiteFooter />
      </div>
    </div>
  )
}