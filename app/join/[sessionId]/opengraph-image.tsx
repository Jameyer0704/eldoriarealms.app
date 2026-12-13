import { ImageResponse } from "next/og"
import { JOIN_OG_CARD, type JoinOgCard } from "@/lib/seo/join-og"

export const alt = "Join an Eldoria adventure"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

function OgCard({ card }: { card: JoinOgCard }) {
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

export default async function JoinOpenGraphImage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  await params
  return new ImageResponse(<OgCard card={JOIN_OG_CARD} />, { ...size })
}