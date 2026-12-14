import { publicPageMetadata } from "@/lib/seo/public-routes"
import { lorePages } from "@/lib/world/lore-pages"
import { PublicShell } from "@/components/marketing/public-shell"
import { WorldIndex } from "@/components/marketing/world-index"
import { signupRedirect } from "@/lib/auth-return-path"
import { STARTER_SCENARIOS } from "@/lib/game/starter-scenarios"

export const dynamic = "force-static"

export const metadata = publicPageMetadata({
  title: "The World of Eldoria",
  path: "/world",
  description:
    "Realms, factions, and companions of Eldoria, a free fantasy RPG you play in the browser.",
})

export default function WorldPage() {
  return (
    <PublicShell
      title="Eldoria"
      kicker="Realms, factions, and companions"
      primaryHref={signupRedirect(`/?scenario=${STARTER_SCENARIOS[0]?.id ?? ""}`)}
      primaryLabel="Play this tale"
    >
      <WorldIndex pages={lorePages()} />
    </PublicShell>
  )
}