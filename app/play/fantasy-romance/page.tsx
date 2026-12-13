import { audienceJsonLd } from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { PlayLanding } from "@/components/marketing/play-landing"

export const dynamic = "force-static"

const TITLE = "Fantasy Romance RPG — Eldoria"
const DESCRIPTION =
  "A free fantasy romance RPG in the browser. Make choices, meet companions, and keep a story that remembers you."
const PATH = "/play/fantasy-romance"

export const metadata = publicPageMetadata({
  title: TITLE,
  path: PATH,
  description: DESCRIPTION,
})

export default function FantasyRomancePlayPage() {
  const origin = siteOriginFromEnv()
  return (
    <PlayLanding
      heading="A fantasy romance you play"
      lede="Eldoria is a fantasy romance told one choice at a time. You meet companions with their own wants, and the story remembers who you trusted."
      points={[
        "Play in the browser. Nothing to install.",
        "Twelve turns a day are free.",
        "Dice, danger, and a slow story. The public tale stays PG-13.",
      ]}
      jsonLd={audienceJsonLd({ origin, path: PATH, name: TITLE, description: DESCRIPTION })}
    />
  )
}