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

export const dynamic = "force-static"

const GUIDES_DESCRIPTION = "Choose a free Eldoria playstyle and start that story in the browser."

export const metadata = publicPageMetadata({
  title: "Playstyle guides — Eldoria",
  path: "/guides",
  description: GUIDES_DESCRIPTION,
})

export default function GuidesPage() {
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
  return (
    <PublicShell title="Guides" kicker="Ways to play">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <GuidesDirectoryClient cards={cards} filters={filters} />
    </PublicShell>
  )
}