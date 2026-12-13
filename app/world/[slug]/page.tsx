import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { PublicShell } from "@/components/marketing/public-shell"
import { LoreArticle } from "@/components/marketing/lore-article"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return lorePages().map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = lorePageBySlug(slug)
  if (!page) return {}
  return publicPageMetadata({
    title: `${page.title} — Eldoria`,
    path: `/world/${page.slug}`,
    description: page.summary.slice(0, 160),
  })
}

export default async function WorldSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  return (
    <PublicShell title={page.title} kicker={page.kicker}>
      <LoreArticle
        page={page}
        jsonLd={breadcrumbJsonLd({
          origin: siteOriginFromEnv(),
          slug: page.slug,
          title: page.title,
        })}
      />
    </PublicShell>
  )
}