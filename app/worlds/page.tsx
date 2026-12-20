import { PublicShell } from "@/components/marketing/public-shell"
import { WorldsDirectoryClient } from "@/app/worlds/worlds-directory-client"
import {
  serializeJsonLd,
  worldsBreadcrumbJsonLd,
  worldsCollectionJsonLd,
  worldsItemListJsonLd,
} from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { worldDirectoryCards, worldDirectoryFilters } from "@/lib/seo/worlds-directory"
import { getAuthSession } from "@/lib/auth"

export const dynamic = "force-dynamic"

const WORLDS_TITLE = "Worlds of Eldoria Realms"
const WORLDS_DESCRIPTION =
  "Browse the realms of Eldoria Realms, read a chronicle, and start a free AI fantasy RPG in your browser."

export const metadata = publicPageMetadata({
  title: WORLDS_TITLE,
  path: "/worlds",
  description: WORLDS_DESCRIPTION,
  image: true,
})

export default async function WorldsPage() {
  const origin = siteOriginFromEnv()
  const cards = worldDirectoryCards()
  const filters = worldDirectoryFilters(cards)
  const graph = [
    worldsCollectionJsonLd({
      origin,
      name: WORLDS_TITLE,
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
    <PublicShell title="Worlds" kicker="Realms of Eldoria">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <WorldsDirectoryClient cards={cards} filters={filters} signedIn={signedIn} />
    </PublicShell>
  )
}
