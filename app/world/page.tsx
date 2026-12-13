import { publicPageMetadata } from "@/lib/seo/public-routes"
import { lorePages } from "@/lib/world/lore-pages"
import { PublicShell } from "@/components/marketing/public-shell"
import { WorldIndex } from "@/components/marketing/world-index"

export const dynamic = "force-static"

export const metadata = publicPageMetadata({
  title: "The World of Eldoria",
  path: "/world",
  description:
    "Realms, factions, and companions of Eldoria, a free fantasy RPG you play in the browser.",
})

export default function WorldPage() {
  return (
    <PublicShell title="Eldoria" kicker="Realms, factions, and companions">
      <WorldIndex pages={lorePages()} />
    </PublicShell>
  )
}