import { describe, expect, it } from "vitest"
import { HERO_CARD_PUBLIC_HOST } from "@/lib/game/hero-card"
import {
  STORY_MOMENT_FILE,
  STORY_MOMENT_HEIGHT,
  STORY_MOMENT_PUBLIC_HOST,
  STORY_MOMENT_PUBLIC_URL,
  STORY_MOMENT_WIDTH,
  buildStoryMomentCard,
  storyMomentShareText,
  storyMomentSvg,
} from "@/lib/game/story-moment-card"

const safe = {
  excerpt: "Rain ticked the gallery rail.",
  campaignTitle: "Tide Ledger",
  heroName: "Mira",
  worldName: "The Sunken Court",
  isMatureSession: false,
}

describe("buildStoryMomentCard", () => {
  it("refuses a mature session before it can print the excerpt", () => {
    expect(buildStoryMomentCard({ ...safe, isMatureSession: true, excerpt: "Rain on the rail." })).toBeNull()
    expect(storyMomentSvg({ ...safe, isMatureSession: true })).toBeNull()
  })

  it("strips markup, drops a tag, and keeps a short line", () => {
    const card = buildStoryMomentCard({
      ...safe,
      excerpt: "<b>Rain</b> ticked the rail.\n\n[CHOICES]\nRun\n<script>alert(1)</script>",
    })
    expect(card?.lines.join(" ")).toBe("Rain ticked the rail.")
    expect(card?.lines.join(" ")).not.toMatch(/script|alert|CHOICES|Run/)
  })

  it("wraps to eight lines and ellipsizes the last", () => {
    const card = buildStoryMomentCard({
      ...safe,
      excerpt: "lantern ".repeat(80),
    })
    expect(card?.lines).toHaveLength(8)
    expect(card?.lines.every((line) => line.length <= 28)).toBe(true)
    expect(card?.lines[7]?.endsWith("…")).toBe(true)
  })

  it("drops a line that is not safe to share", () => {
    expect(buildStoryMomentCard({ ...safe, excerpt: "a mature tale" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "NSFW scene" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "18+ only" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "an adult vow" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "lookVibe: velvet" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "an orgasm in the hall" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "   " })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "https://evil.example/x" })).toBeNull()
  })

  it("falls back on names and omits a bad reaction or turn", () => {
    const card = buildStoryMomentCard({
      ...safe,
      heroName: "  ",
      campaignTitle: "<b></b>",
      worldName: "   ",
      reactionLabel: "<script>",
      turnNumber: 0,
    })
    expect(card?.heroName).toBe("Adventurer")
    expect(card?.campaignTitle).toBe("Adventure")
    expect(card?.worldName).toBe("Eldoria")
    expect(card?.reactionLabel).toBeNull()
    expect(card?.turnNumber).toBeNull()
  })

  it("keeps a safe reaction and an in-range turn", () => {
    const card = buildStoryMomentCard({ ...safe, reactionLabel: "Plot twist", turnNumber: 4.9 })
    expect(card?.reactionLabel).toBe("Plot twist")
    expect(card?.turnNumber).toBe(4)
  })
})

describe("storyMomentSvg", () => {
  it("is a 1080 by 1350 parchment card with escaped text", () => {
    expect(STORY_MOMENT_PUBLIC_HOST).toBe(HERO_CARD_PUBLIC_HOST)
    const svg = storyMomentSvg({ ...safe, heroName: `Tom & "Jen"` })
    expect(svg).toContain(`width="${STORY_MOMENT_WIDTH}"`)
    expect(svg).toContain(`height="${STORY_MOMENT_HEIGHT}"`)
    expect(svg).toContain("ELDORIA")
    expect(svg).toContain("#0d0d14")
    expect(svg).toContain("#e4c27a")
    expect(svg).toContain("Tom &amp; &quot;Jen&quot;")
    expect(svg).not.toContain(`Tom & "Jen"`)
    expect(svg).toContain(STORY_MOMENT_PUBLIC_HOST)
    expect(svg).not.toMatch(/<script|<foreignObject|<image|<img|href="https?:/i)
    const card = buildStoryMomentCard(safe)
    expect(card).not.toBeNull()
    expect(storyMomentShareText(card!)).toContain("Rain ticked the gallery")
    expect(storyMomentShareText(card!)).toContain("rail.")
    expect(storyMomentShareText(card!)).toContain(STORY_MOMENT_PUBLIC_URL)
    expect(STORY_MOMENT_FILE).toBe("eldoria-story-moment.png")
  })
})