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
import { getAuthSession } from "@/lib/auth"

export const dynamic = "force-dynamic"

const WORLDS_DESCRIPTION = "Read an Eldoria realm chronicle or start that story in the browser."

export const metadata = publicPageMetadata({
  title: "Realms of Eldoria",
  path: "/worlds",
  description: WORLDS_DESCRIPTION,
})

export default async function WorldsPage() {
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
  let signedIn = false
  try {
    const authSession = await getAuthSession()
    signedIn = Boolean(authSession?.user?.id)
  } catch {
    signedIn = false
  }
  return (
    <PublicShell title="Realms" kicker="Explore Eldoria">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <p className="mb-4 max-w-2xl leading-relaxed">
        Choose a destination to start or resume a story. To travel with your current hero,
        open the map in your adventure and choose Beyond the harbor.
      </p>
      <WorldsDirectoryClient cards={cards} filters={filters} signedIn={signedIn} />
    </PublicShell>
  )
}
