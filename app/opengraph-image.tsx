import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

export const alt = "Eldoria — a free fantasy RPG you play in the browser"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function OpenGraphImage() {
  const bytes = await readFile(join(process.cwd(), "public/images/hero-desktop-16x9.jpg"))
  const src = `data:image/jpeg;base64,${bytes.toString("base64")}`

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#1a1216",
        }}
      >
        <img src={src} width={1200} height={630} alt="" style={{ objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 280,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            padding: "64px",
            background: "linear-gradient(transparent, #1a1216)",
          }}
        >
          <div style={{ fontSize: 72, color: "#f6f1ea" }}>Eldoria</div>
          <div style={{ fontSize: 28, color: "#f6f1ea", marginTop: 8 }}>
            A story that remembers the way you choose.
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
