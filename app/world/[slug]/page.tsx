import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"
import { WORLD_REALMS, worldRealmBySlug } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { PublicShell } from "@/components/marketing/public-shell"
import { LoreArticle } from "@/components/marketing/lore-article"
import { RealmArticle } from "@/components/marketing/realm-article"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return [
    ...lorePages().map((page) => ({ slug: page.slug })),
    ...WORLD_REALMS.map((realm) => ({ slug: realm.slug })),
  ]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const realm = worldRealmBySlug(slug)
  if (realm) {
    return publicPageMetadata({
      title: `${realm.title} — Eldoria`,
      path: `/world/${realm.slug}`,
      description: realm.summary.slice(0, 160),
      image: false,
    })
  }
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  return publicPageMetadata({
    title: `${page.title} — Eldoria`,
    path: `/world/${page.slug}`,
    description: page.summary.slice(0, 160),
    image: false,
  })
}

export default async function WorldSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const realm = worldRealmBySlug(slug)
  if (realm) {
    return (
      <PublicShell
        title={realm.title}
        kicker={realm.kicker}
        primaryHref="/"
        primaryLabel="Play Eldoria"
      >
        <RealmArticle realm={realm} origin={siteOriginFromEnv()} />
      </PublicShell>
    )
  }
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  const isRegion = page.kind === "region"
  return (
    <PublicShell
      title={page.title}
      kicker={page.kicker}
      hidePageHeader={isRegion}
      footerMobileExpanded={isRegion}
      primaryHref={isRegion ? undefined : "/"}
      primaryLabel={isRegion ? undefined : "Play Eldoria"}
    >
      <LoreArticle
        page={page}
        beginHref="/"
        jsonLd={breadcrumbJsonLd({
          origin: siteOriginFromEnv(),
          slug: page.slug,
          title: page.title,
        })}
      />
    </PublicShell>
  )
}
