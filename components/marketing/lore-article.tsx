import Image from "next/image"
import Link from "next/link"
import type { LorePage } from "@/lib/world/lore-pages"
import { PrimaryAction } from "@/components/ui/primary-action"

function JsonLd({ jsonLd }: { jsonLd: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

function RegionLoreArticle({
  page,
  jsonLd,
  beginHref,
}: {
  page: LorePage
  jsonLd: Record<string, unknown>
  beginHref: string
}) {
  const exploreLinks = page.related.filter((link) => link.href !== "/" && link.label !== "Play free")
  return (
    <article className="min-w-0 space-y-8 text-base leading-relaxed text-muted-foreground">
      <JsonLd jsonLd={jsonLd} />
      <div className="relative -mx-4 sm:mx-0 sm:rounded-2xl overflow-hidden min-h-[11rem] aspect-[16/10] max-h-56 sm:max-h-64">
        {page.heroImage ? (
          <Image
            src={page.heroImage}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 42rem"
            className="object-cover"
            priority
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.045_345/0.95)] via-[oklch(0.18_0.04_345/0.55)] to-[oklch(0.22_0.035_345/0.4)]" />
        <div className="absolute inset-x-0 bottom-0 p-4 pt-16 min-w-0">
          <p className="text-sm text-primary/90">{page.kicker}</p>
          <h1 className="font-display text-3xl font-semibold tracking-wide text-foreground break-words mt-1">
            {page.title}
          </h1>
          <p className="text-base text-foreground/85 mt-2 break-words line-clamp-3">{page.summary}</p>
        </div>
      </div>
      <div className="space-y-3">
        {page.body.map((para) => (
          <p key={para.slice(0, 48)} className="text-foreground/90 break-words">
            {para}
          </p>
        ))}
      </div>
      {page.places && page.places.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl text-foreground">Places</h2>
          <div className="grid gap-3">
            {page.places.map((place) => (
              <div
                key={place.name}
                className="rounded-2xl border border-border/80 bg-card/40 px-4 py-3 min-h-11"
              >
                <p className="font-display text-lg text-primary break-words">{place.name}</p>
                <p className="text-base text-muted-foreground mt-1 break-words">{place.mood}</p>
                <p className="text-sm text-foreground/80 mt-2 break-words">{place.hook}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {exploreLinks.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-display text-base text-gilt">Explore further</h2>
          <div className="flex flex-wrap gap-2">
            {exploreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full border border-primary/35 px-4 text-base text-primary hover:bg-primary/10 break-words"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <PrimaryAction href={beginHref}>Begin your tale</PrimaryAction>
    </article>
  )
}

export function LoreArticle({
  page,
  jsonLd,
  beginHref,
}: {
  page: LorePage
  jsonLd: Record<string, unknown>
  beginHref?: string
}) {
  if (page.kind === "region" && beginHref) {
    return <RegionLoreArticle page={page} jsonLd={jsonLd} beginHref={beginHref} />
  }

  return (
    <article className="space-y-6 text-sm leading-relaxed text-muted-foreground">
      <JsonLd jsonLd={jsonLd} />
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