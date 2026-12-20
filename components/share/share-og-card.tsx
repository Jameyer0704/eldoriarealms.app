import { ImageResponse } from "next/og"
import { notFound } from "next/navigation"
import { inspectPublicShareSnapshot } from "@/components/share/share-store"
import { sessionEverMature } from "@/components/share/session-ever-mature"
import { PUBLIC_HOST } from "@/lib/seo/default-origin"

export const SHARE_OG_SIZE = { width: 1200, height: 675 }
export const SHARE_OG_CONTENT_TYPE = "image/png"
export const SHARE_OG_ALT = "A shared moment from Eldoria Realms"

function clip(text: string, max: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 1).trimEnd()}…`
}

function ShareOgCard({
  scene,
  quote,
  heroName,
}: {
  scene: string
  quote: string
  heroName: string
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "linear-gradient(160deg, #0d0d14 0%, #1a1428 52%, #0d0d14 100%)",
        padding: "64px 72px",
      }}
    >
      <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, color: "#e4c27a" }}>
        ELDORIA REALMS
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 28, color: "#e4c27a" }}>{clip(scene, 64)}</div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 40,
            lineHeight: 1.3,
            color: "#f4efe4",
            maxWidth: 1040,
          }}
        >
          {`“${clip(quote, 160)}”`}
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 28, color: "#c8b89a" }}>
          {clip(heroName, 40)}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 24, color: "#e4c27a" }}>{PUBLIC_HOST}</div>
    </div>
  )
}

export async function renderShareOgImage(id: string): Promise<ImageResponse> {
  const view = await inspectPublicShareSnapshot(id)
  if (view.kind === "blocked") notFound()
  if (view.kind === "ok" && (await sessionEverMature(view.sessionId))) notFound()
  const snapshot = view.kind === "ok" ? view.snapshot : null
  const scene = snapshot
    ? `${snapshot.sceneTitle} · ${snapshot.sceneLocation}`
    : "A moment from the tale"
  const quote = snapshot?.quotedLine ?? "Play a free fantasy story that remembers you."
  const heroName = snapshot?.heroName ?? "Eldoria"
  return new ImageResponse(<ShareOgCard scene={scene} quote={quote} heroName={heroName} />, {
    ...SHARE_OG_SIZE,
  })
}
