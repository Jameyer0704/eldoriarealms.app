import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { createElement } from "react"
import {
  cartoonPortraitPath,
  paintedPortraitPath,
  portraitFallbackChain,
  portraitSlugFromNpcId,
  slugFromDisplayName,
  type CartoonPortraitMood,
} from "@/components/bonds/cartoon-portrait"
import { CartoonPortraitFrame } from "@/components/bonds/cartoon-portrait-frame"
import { BondCard } from "@/components/bonds/bond-card"
import { NpcDetailSheet } from "@/components/bonds/npc-detail-sheet"
import { boardCartoonPortraitPath, boardPortraitSrc } from "@/components/game/board-cartoon-portraits"

// Paths only: no image files are read. Placeholder ids stand in for missing art.
const MOODS: CartoonPortraitMood[] = ["neutral", "warm", "guarded", "hurt"]
const cartoon = (slug: string, mood: string) => "/assets/cartoon/portraits/portrait-" + slug + "-" + mood + ".webp"
const painted = (slug: string) => "/images/eldoria/portraits/portrait-" + slug + "-neutral.webp"

const SEVEN: { id: string; name: string; slug: string }[] = [
  { id: "mara", name: "Mara", slug: "mara" },
  { id: "mara_bell", name: "Mara", slug: "mara" },
  { id: "isyra_veil", name: "Isyra Vale", slug: "isyra-vale" },
  { id: "theron_frosthold", name: "Theron Ashvein", slug: "theron-ashvein" },
  { id: "daren_ember", name: "Daren Coalhand", slug: "daren-coalhand" },
  { id: "kael_rivervale", name: "Kael Thornmantle", slug: "kael-thornmantle" },
  { id: "sera_llerivalen", name: "Seraphine Dumont", slug: "seraphine-dumont" },
  { id: "lyra_silvergale", name: "Lyra Moonwhisper", slug: "lyra-moonwhisper" },
]

const SHIPPED: { id: string; slug: string }[] = [
  { id: "brenna_kestrel", slug: "brenna-kestrel" },
  { id: "cael_maren", slug: "cael-maren" },
  { id: "calista_vane", slug: "calista-moreau" },
  { id: "voss_valen", slug: "cassian-valen" },
  { id: "corvus_ash", slug: "corvus-sterling" },
  { id: "freya_iron", slug: "freya-stonehelm" },
  { id: "garrick_ash", slug: "garrick-vance" },
  { id: "ignis_khor", slug: "ignis-ashborn" },
  { id: "malakai_veil", slug: "malakai-dusk" },
  { id: "miri_lark", slug: "miri" },
  { id: "nerissa_tide", slug: "nerissa-solis" },
  { id: "orren_vale", slug: "orren-vale" },
  { id: "rowan_silk", slug: "rowan-belladonna" },
  { id: "sable_marr", slug: "sable-marr" },
  { id: "sylva_thorn", slug: "sylva-nightbloom" },
  { id: "tomas_briar", slug: "tomas-redfern" },
  { id: "torin_frost", slug: "torin-skaldsson" },
  { id: "ysra_venn", slug: "ysra-venn" },
  { id: "zephyr_quill", slug: "zephyr-thorne" },
]

function srcs(html: string): string[] {
  return [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]!.replace(/&amp;/g, "&"))
}

describe("bonds portrait slug mapping", () => {
  it("maps the 7 canon ids and mara_bell to the correct cartoon and painted URLs for every mood", () => {
    for (const c of SEVEN) {
      expect(portraitSlugFromNpcId(c.id)).toBe(c.slug)
      for (const mood of MOODS) {
        expect(cartoonPortraitPath(c.id, mood)).toBe(cartoon(c.slug, mood))
      }
      expect(paintedPortraitPath(c.id, "neutral")).toBe(painted(c.slug))
    }
  })

  it("builds the fallback chain mood -> cartoon neutral -> painted neutral for cartoon-backed NPCs and skips missing cartoon files for painted-only leads", () => {
    expect(portraitFallbackChain("ysra_venn", "warm")).toEqual([
      cartoon("ysra-venn", "warm"),
      cartoon("ysra-venn", "neutral"),
      painted("ysra-venn"),
    ])
    for (const c of SEVEN) {
      expect(portraitFallbackChain(c.id, "warm")).toEqual([painted(c.slug)])
      expect(portraitFallbackChain(c.id, "neutral")).toEqual([painted(c.slug)])
    }
  })

  it("treats a missing mood as neutral (the frame default)", () => {
    const html = renderToStaticMarkup(
      createElement(CartoonPortraitFrame, { npcId: "theron_frosthold", name: "Theron Ashvein" }),
    )
    expect(srcs(html)[0]).toBe(painted("theron-ashvein"))
  })

  it("falls back from a missing mood file to cartoon neutral, then painted neutral, for a canon id", () => {
    expect(portraitFallbackChain("ysra_venn", "hurt")).toEqual([
      cartoon("ysra-venn", "hurt"),
      cartoon("ysra-venn", "neutral"),
      painted("ysra-venn"),
    ])
    expect(portraitFallbackChain("isyra_veil", "hurt")).toEqual([painted("isyra-vale")])
  })

  it("renders bonds cards and the NPC detail sheet with the mapped slug for canon ids", () => {
    for (const c of SEVEN) {
      const subject = {
        id: c.id,
        name: c.name,
        role: "lead",
        affection: 6,
        trust: 5,
        tension: 0,
        stage: "spark",
        romanceDeclined: false,
      }
      const card = renderToStaticMarkup(
        createElement(BondCard, { subject, onOpen: () => {} } as never),
      )
      expect(srcs(card)[0], "bond card " + c.id).toBe(painted(c.slug))
      const sheet = renderToStaticMarkup(
        createElement(NpcDetailSheet, {
          data: { ...subject, remembered: [], giftsReceived: [] },
          onClose: () => {},
        } as never),
      )
      expect(srcs(sheet)[0], "detail sheet " + c.id).toBe(painted(c.slug))
    }
  })

  it("ends on the monogram placeholder, not an image, once every fallback failed", async () => {
    // The frame swaps to the monogram only in the browser after the last onError,
    // so check that the source defines that branch.
    const fs = await import("node:fs")
    const frame = fs.readFileSync("components/bonds/cartoon-portrait-frame.tsx", "utf8")
    expect(frame).toMatch(/if \(failedAll\)/)
    expect(frame).toMatch(/monogramForName\(name\)/)
    expect(frame).toMatch(/if \(index >= chain\.length - 1\) setFailedAll\(true\)/)
  })

  it("leaves dialogue (display-name slug) and board resolver outputs unchanged for the same characters", () => {
    for (const c of SEVEN) {
      const dialogueId = slugFromDisplayName(c.name)
      expect(dialogueId).toBe(c.slug)
      expect(cartoonPortraitPath(dialogueId, "neutral")).toBe(cartoon(c.slug, "neutral"))
      for (const mood of MOODS) {
        // LVEA-15: the board no longer requests the 7 missing cartoon files;
        // it uses the existing painted neutral instead (bonds/dialogue unchanged).
        expect(boardCartoonPortraitPath(c.id, mood)).toBeNull()
        expect(boardPortraitSrc(c.id, mood)).toBe(painted(c.slug))
      }
    }
  })

  it("keeps all 19 shipped slugs resolving on bonds, dialogue and board", () => {
    expect(SHIPPED).toHaveLength(19)
    for (const s of SHIPPED) {
      for (const mood of MOODS) {
        expect(cartoonPortraitPath(s.id, mood), "bonds " + s.id).toBe(cartoon(s.slug, mood))
        expect(cartoonPortraitPath(s.slug, mood), "dialogue " + s.slug).toBe(cartoon(s.slug, mood))
        // The board resolves by canon id through its own map; ids it does not map
        // fall back to the painted plate (pre-existing behaviour, unchanged here).
        const board = boardCartoonPortraitPath(s.id, mood)
        if (board !== null) expect(board, "board " + s.id).toBe(cartoon(s.slug, mood))
        expect(boardCartoonPortraitPath(s.slug, mood), "board slug " + s.slug).toBe(cartoon(s.slug, mood))
      }
      expect(paintedPortraitPath(s.id, "neutral")).toBe(painted(s.slug))
    }
  })

  it("keeps unknown ids on the plain underscore-to-hyphen slug", () => {
    expect(portraitSlugFromNpcId("some_new_npc")).toBe("some-new-npc")
    expect(cartoonPortraitPath("placeholder-npc", "neutral")).toBe(cartoon("placeholder-npc", "neutral"))
  })
})
