import { ImageResponse } from "next/og"

export const alt = "Eldoria — a free fantasy RPG you play in the browser"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0d0d14",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 8, color: "#e4c27a" }}>LIVING REALMS</div>
        <div style={{ fontSize: 84, color: "#f4efe4", marginTop: 16 }}>ELDORIA</div>
        <div style={{ fontSize: 32, color: "#f4efe4", marginTop: 24, maxWidth: 860 }}>
          A free fantasy story where you are the hero. Make a choice. Roll the dice.
        </div>
      </div>
    ),
    { ...size },
  )
}