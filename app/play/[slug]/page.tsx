import { notFound } from "next/navigation"
import { PlayLanding } from "@/components/marketing/play-landing"
import { audienceJsonLd, breadcrumbListJsonLd, faqPageJsonLd } from "@/lib/seo/json-ld"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { getAuthSession } from "@/lib/auth"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return PLAY_LANDINGS.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = playLandingBySlug(slug)
  if (!page) notFound()
  return publicPageMetadata({
    title: page.title,
    path: page.path,
    description: page.description,
    image: false,
  })
}

export default async function PlaySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = playLandingBySlug(slug)
  if (!page) notFound()
  const origin = siteOriginFromEnv()
  let signedIn = false
  try {
    const authSession = await getAuthSession()
    signedIn = Boolean(authSession?.user?.id)
  } catch {
    signedIn = false
  }
  return (
    <PlayLanding
      slug={page.slug}
      heading={page.heading}
      lede={page.lede}
      points={page.points}
      sections={page.sections}
      heroImage={page.heroImage}
      relatedSlugs={page.relatedSlugs}
      faqs={page.faqs}
      scenarioId={page.scenarioId}
      signedIn={signedIn}
      primaryCtaLabel={page.primaryCtaLabel}
      footerTagline={page.sections?.length ? "A ValidatedHire product" : undefined}
      jsonLd={[
        breadcrumbListJsonLd({
          origin,
          crumbs: [
            { name: "Eldoria", path: "/" },
            { name: "Guides", path: "/guides" },
            { name: page.heading, path: page.path },
          ],
        }),
        audienceJsonLd({ origin, path: page.path, name: page.title, description: page.description }),
        faqPageJsonLd(page.faqs),
      ]}
    />
  )
}