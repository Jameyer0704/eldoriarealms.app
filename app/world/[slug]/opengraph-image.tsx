import { ImageResponse } from "next/og"
import { getWorldOgCardData, type OgCardData } from "@/lib/seo/og-card-data"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export const alt = "Eldoria world"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return [
    ...lorePages().map((page) => ({ slug: page.slug })),
    ...WORLD_REALMS.map((realm) => ({ slug: realm.slug })),
  ]
}

function OgCard({ card }: { card: OgCardData }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background: "linear-gradient(160deg, #0d0d14 0%, #1a1428 52%, #0d0d14 100%)",
        padding: "72px",
      }}
    >
      <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#e4c27a" }}>ELDORIA</div>
      <div style={{ display: "flex", marginTop: 28 }}>
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: 2,
            color: "#e4c27a",
            border: "2px solid #e4c27a",
            padding: "8px 16px",
            borderRadius: 999,
          }}
        >
          {card.badge}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 64,
          color: "#f4efe4",
          marginTop: 28,
          lineHeight: 1.15,
        }}
      >
        {card.title}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 28,
          color: "#f4efe4",
          marginTop: 24,
          maxWidth: 900,
          lineHeight: 1.35,
        }}
      >
        {card.subtitle}
      </div>
    </div>
  )
}

export default async function WorldOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const card = getWorldOgCardData(slug)
  return new ImageResponse(<OgCard card={card} />, { ...size })
}