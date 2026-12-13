import { ImageResponse } from "next/og"
import { getPlayOgCardData, type OgCardData } from "@/lib/seo/og-card-data"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"

export const alt = "Play an Eldoria story"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return PLAY_LANDINGS.map((page) => ({ slug: page.slug }))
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

export default async function PlayOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const card = getPlayOgCardData(slug)
  return new ImageResponse(<OgCard card={card} />, { ...size })
}