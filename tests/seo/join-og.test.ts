import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { JOIN_OG_CARD } from "@/lib/seo/join-og"

const banned = /mature|adult|nsfw|18\+|21\+/i

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("join og card", () => {
  it("paints a fixed PG-13 invite and nothing from a session", () => {
    expect(JOIN_OG_CARD).toEqual({
      badge: "CO-OP INVITE",
      title: "Join an Adventure in Eldoria",
      subtitle: "Step into a shared fantasy campaign — host covers turns, free to join.",
    })
    expect(`${JOIN_OG_CARD.badge}\n${JOIN_OG_CARD.title}\n${JOIN_OG_CARD.subtitle}`).not.toMatch(banned)
    const source = read("lib/seo/join-og.ts")
    expect(source).not.toMatch(/from "@\/lib\/db"|story_memory|content_mode|fetch\(|generateText/)
    expect(source).not.toMatch(banned)
  })

  it("follows the static Satori card and ignores the session id", () => {
    const source = read("app/join/[sessionId]/opengraph-image.tsx")
    expect(source).toMatch(/from "next\/og"/)
    expect(source).toMatch(/export const alt = "Join an Eldoria adventure"/)
    expect(source).toMatch(/width: 1200/)
    expect(source).toMatch(/height: 630/)
    expect(source).toMatch(/image\/png/)
    expect(source).toMatch(/params: Promise<\{ sessionId: string \}>/)
    expect(source).toMatch(/await params/)
    expect(source).toMatch(/JOIN_OG_CARD/)
    expect(source).toMatch(/display: "flex"/)
    expect(source).toMatch(/ELDORIA/)
    expect(source).toMatch(/linear-gradient\(160deg, #0d0d14/)
    expect(source).toMatch(/#e4c27a/)
    expect(source).toMatch(/#f4efe4/)
    expect(source).not.toMatch(/fetch\(|fonts:|https?:\/\/|generateStaticParams|generateImageMetadata|notFound\(|from "@\/lib\/db"|story_memory|content_mode/)
    expect(source).not.toMatch(banned)
    expect(source).toMatch(/\{card\.title\}/)
    expect(source).not.toMatch(/preview\.name|dbSession/)
  })

  it("keeps the join screen tappable and the server gate in place", () => {
    const client = read("app/join/[sessionId]/client.tsx")
    expect(client).toMatch(/min-h-\[44px\]/)
    expect(client).toMatch(/text-base/)
    expect(client).toMatch(/Host covers turns — free to join/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/safe-area-body/)
    expect(client).toMatch(/env\(safe-area-inset-top\)/)
    expect(client).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(client).not.toMatch(/from "@\/components\/ui\/input"|md:text-sm/)
    expect(client).not.toMatch(banned)

    const page = read("app/join/[sessionId]/page.tsx")
    expect(page).toMatch(/joinBlock\(/)
    expect(page).toMatch(/Join an adventure — Eldoria/)
    expect(page).toMatch(/params: Promise<\{ sessionId: string \}>/)
    expect(page).not.toMatch(/opengraph-image|JOIN_OG_CARD/)
  })
})