import { audienceJsonLd } from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { PlayLanding } from "@/components/marketing/play-landing"

export const dynamic = "force-static"

const TITLE = "Solo Tabletop RPG — Eldoria"
const DESCRIPTION =
  "A free solo tabletop RPG in the browser. One hero, real dice, and a story that remembers you."
const PATH = "/play/solo-rpg"

export const metadata = publicPageMetadata({
  title: TITLE,
  path: PATH,
  description: DESCRIPTION,
})

export default function SoloRpgPlayPage() {
  const origin = siteOriginFromEnv()
  return (
    <PlayLanding
      heading="A solo tabletop RPG in your browser"
      lede="You do not need a table or a party. Eldoria deals the dice, keeps the rules, and writes the next scene from what you do."
      points={[
        "One hero. You can still meet companions on the road.",
        "Rolls are real. Failed checks change the scene.",
        "Twelve turns a day are free.",
      ]}
      jsonLd={audienceJsonLd({ origin, path: PATH, name: TITLE, description: DESCRIPTION })}
    />
  )
}