import { describe, expect, it } from "vitest"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { createElement } from "react"
import { boardCartoonPortraitPath, boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import {
  cartoonPortraitPath,
  portraitSlugFromNpcId,
  slugFromDisplayName,
  type CartoonPortraitMood,
} from "@/components/bonds/cartoon-portrait"
import { ScenePortrait } from "@/components/scene/scene-portrait"

// Path resolution + local file existence only; images are not fetched or rendered.
const MOODS: CartoonPortraitMood[] = ["neutral", "warm", "guarded", "hurt"]
const cartoon = (slug: string, mood: string) => "/assets/cartoon/portraits/portrait-" + slug + "-" + mood + ".webp"
const painted = (slug: string) => "/images/eldoria/portraits/portrait-" + slug + "-neutral.webp"
const onDisk = (url: string) => existsSync(join(process.cwd(), "public", url))

const THIRTEEN: { id: string; slug: string }[] = [
  { id: "calista_vane", slug: "calista-moreau" },
  { id: "voss_valen", slug: "cassian-valen" },
  { id: "corvus_ash", slug: "corvus-sterling" },
  { id: "freya_iron", slug: "freya-stonehelm" },
  { id: "garrick_ash", slug: "garrick-vance" },
  { id: "ignis_khor", slug: "ignis-ashborn" },
  { id: "malakai_veil", slug: "malakai-dusk" },
  { id: "nerissa_tide", slug: "nerissa-solis" },
  { id: "rowan_silk", slug: "rowan-belladonna" },
  { id: "sylva_thorn", slug: "sylva-nightbloom" },
  { id: "tomas_briar", slug: "tomas-redfern" },
  { id: "torin_frost", slug: "torin-skaldsson" },
  { id: "zephyr_quill", slug: "zephyr-thorne" },
]

const SEVEN_NO_CARTOON: { ids: string[]; slug: string }[] = [
  { ids: ["mara", "mara_bell"], slug: "mara" },
  { ids: ["kael_rivervale", "kael-thornmantle"], slug: "kael-thornmantle" },
  { ids: ["sera_llerivalen", "seraphine-dumont"], slug: "seraphine-dumont" },
  { ids: ["theron_frosthold", "theron-ashvein"], slug: "theron-ashvein" },
  { ids: ["lyra_silvergale", "lyra-moonwhisper"], slug: "lyra-moonwhisper" },
  { ids: ["daren_ember", "daren-coalhand"], slug: "daren-coalhand" },
  { ids: ["isyra_veil", "isyra-vale"], slug: "isyra-vale" },
]

const SIX_LEADS: { ids: string[]; slug: string }[] = [
  { ids: ["brenna-kestrel", "brenna_kestrel"], slug: "brenna-kestrel" },
  { ids: ["sable-marr", "sable_marr"], slug: "sable-marr" },
  { ids: ["ysra_venn", "ysra-venn"], slug: "ysra-venn" },
  { ids: ["orren_vale", "orren-vale"], slug: "orren-vale" },
  { ids: ["miri_lark", "miri"], slug: "miri" },
  { ids: ["cael_maren", "cael-maren"], slug: "cael-maren" },
]

describe("board portrait gaps (LVEA-15)", () => {
  it("resolves the 13 unmapped canon ids to existing cartoon URLs on the board", () => {
    expect(THIRTEEN).toHaveLength(13)
    for (const c of THIRTEEN) {
      for (const mood of MOODS) {
        const url = boardPortraitSrc(c.id, mood)
        expect(url, c.id).toBe(cartoon(c.slug, mood))
        expect(onDisk(url), "file for " + c.id).toBe(true)
      }
    }
  })

  it("resolves Mara and the 6 leads without cartoon files to their existing painted neutrals, never a cartoon URL", () => {
    expect(SEVEN_NO_CARTOON).toHaveLength(7)
    for (const c of SEVEN_NO_CARTOON) {
      for (const id of c.ids) {
        for (const mood of MOODS) {
          expect(boardCartoonPortraitPath(id, mood), id).toBeNull()
          const url = boardPortraitSrc(id, mood)
          expect(url, id).toBe(painted(c.slug))
          expect(url).not.toContain("/assets/cartoon/")
          expect(onDisk(url), "painted file for " + id).toBe(true)
        }
      }
    }
  })

  it("keeps the 6 already-working leads on their existing cartoon URLs", () => {
    for (const c of SIX_LEADS) {
      for (const id of c.ids) {
        for (const mood of MOODS) {
          expect(boardPortraitSrc(id, mood), id).toBe(cartoon(c.slug, mood))
          expect(onDisk(cartoon(c.slug, mood))).toBe(true)
        }
      }
    }
  })

  it("leaves bonds and dialogue paths unchanged for the 13, the 7 and the 6", () => {
    for (const c of THIRTEEN) {
      expect(portraitSlugFromNpcId(c.id)).toBe(c.slug)
      for (const mood of MOODS) {
        expect(cartoonPortraitPath(c.id, mood)).toBe(cartoon(c.slug, mood))
        expect(cartoonPortraitPath(c.slug, mood)).toBe(cartoon(c.slug, mood))
      }
    }
    for (const c of SEVEN_NO_CARTOON) {
      for (const id of c.ids) expect(portraitSlugFromNpcId(id)).toBe(c.slug)
    }
    for (const c of SIX_LEADS) expect(portraitSlugFromNpcId(c.ids[1]!)).toBe(c.slug)
    expect(slugFromDisplayName("Theron Ashvein")).toBe("theron-ashvein")
    expect(cartoonPortraitPath(slugFromDisplayName("Calista Moreau"), "neutral")).toBe(cartoon("calista-moreau", "neutral"))
  })

  it("resolves an unknown id to a painted path that does not exist, and ScenePortrait keeps rendering the image until it errors", () => {
    const url = boardPortraitSrc("some_new_npc", "neutral")
    expect(url).toBe(painted("some-new-npc"))
    expect(onDisk(url)).toBe(false)
    const html = renderToStaticMarkup(createElement(ScenePortrait, { src: url, mood: "neutral", alt: "Some New Npc" }))
    expect(html).toContain('data-testid="scene-portrait"')
    expect(html).toContain(url)
  })

  it("defines the onError fallback to the monogram in ScenePortrait (source-only; SSR cannot fire onError)", () => {
    const src = readFileSync("components/scene/scene-portrait.tsx", "utf8")
    expect(src).toMatch(/onError=\{\(\) => setFailedSrc\(display\.src\)\}/)
    expect(src).toMatch(/if \(failedSrc === display\.src\)/)
    expect(src).toMatch(/data-testid="scene-portrait-monogram"/)
    expect(src).toMatch(/monogramForName\(alt\)/)
    // retry when a new portrait arrives
    const a = readFileSync("components/scene/scene-portrait.module.css", "utf8")
    expect(a).toMatch(/\.monogram \{/)
  })
})
