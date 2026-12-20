import { PublicShell } from "@/components/marketing/public-shell"
import { GuidesDirectoryClient } from "@/app/guides/guides-directory-client"
import {
  guidesBreadcrumbJsonLd,
  guidesCollectionJsonLd,
  guidesItemListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { guideDirectoryCards, guideDirectoryFilters } from "@/lib/seo/guides-directory"
import { getAuthSession } from "@/lib/auth"

export const dynamic = "force-dynamic"

const GUIDES_DESCRIPTION = "Choose a free Eldoria playstyle and start that story in the browser."

export const metadata = publicPageMetadata({
  title: "Playstyle guides — Eldoria",
  path: "/guides",
  description: GUIDES_DESCRIPTION,
  image: true,
})

export default async function GuidesPage() {
  const origin = siteOriginFromEnv()
  const cards = guideDirectoryCards()
  const filters = guideDirectoryFilters(cards)
  const graph = [
    guidesCollectionJsonLd({
      origin,
      name: "Playstyle guides — Eldoria",
      description: GUIDES_DESCRIPTION,
    }),
    guidesItemListJsonLd({ origin, cards }),
    guidesBreadcrumbJsonLd({ origin }),
  ]
  let signedIn = false
  try {
    const authSession = await getAuthSession()
    signedIn = Boolean(authSession?.user?.id)
  } catch {
    signedIn = false
  }
  return (
    <PublicShell title="Guides" kicker="Ways to play">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <GuidesDirectoryClient cards={cards} filters={filters} signedIn={signedIn} />
    </PublicShell>
  )
}