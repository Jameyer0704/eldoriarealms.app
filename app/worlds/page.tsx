import { PublicShell } from "@/components/marketing/public-shell"
import {
  serializeJsonLd,
  worldsBreadcrumbJsonLd,
  worldsCollectionJsonLd,
  worldsItemListJsonLd,
} from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { worldDirectoryCards, worldDirectoryFilters } from "@/lib/seo/worlds-directory"
import { WorldsDirectoryClient } from "@/app/worlds/worlds-directory-client"

export const dynamic = "force-static"

const WORLDS_DESCRIPTION = "Read an Eldoria realm chronicle or start that story in the browser."

export const metadata = publicPageMetadata({
  title: "Realms of Eldoria",
  path: "/worlds",
  description: WORLDS_DESCRIPTION,
})

export default function WorldsPage() {
  const origin = siteOriginFromEnv()
  const cards = worldDirectoryCards()
  const filters = worldDirectoryFilters(cards)
  const graph = [
    worldsCollectionJsonLd({
      origin,
      name: "Realms of Eldoria",
      description: WORLDS_DESCRIPTION,
    }),
    worldsItemListJsonLd({ origin, cards }),
    worldsBreadcrumbJsonLd({ origin }),
  ]
  return (
    <PublicShell title="Realms" kicker="Places to begin">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <WorldsDirectoryClient cards={cards} filters={filters} />
    </PublicShell>
  )
}