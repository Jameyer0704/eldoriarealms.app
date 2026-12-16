// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { HarborSprite, SpritePicker, defaultHarborLook } from "@/components/character/harbor-sprite"
import { selectionForPreset } from "@/lib/content/hero"
import { LINEAGES, presetAppearance, type CharacterAppearance } from "@/lib/game/appearance"
import {
  CHARACTER_META_PREFIX,
  characterMetaFromConditions,
  encodeCharacterMeta,
  visibleConditions,
  type CharacterMeta,
} from "@/lib/game/character-meta"
import { editWalkingLook, walkingLook } from "@/lib/game/harbor-look"

const body: CharacterAppearance = {
  ...presetAppearance("scholar"),
  lineage: "tiefling",
  features: ["horns", "freckles"],
  build: "compact",
  hairStyle: "slicked",
  eyeShape: "round",
}
const scholar = {
  gender: "nonbinary",
  pronouns: "they/them",
  hair: "Silver",
  eyes: "Violet",
  skinTone: "Warm beige",
  palette: "Forest sage",
  style: "Starlight robes",
  archetypeTitle: "The Scholar",
  archetypeId: "scholar",
  appearance: body,
  hero: selectionForPreset("scholar"),
} satisfies CharacterMeta

function heroArt(look?: string, ancestry?: string) {
  return renderToStaticMarkup(React.createElement(HarborSprite, { actor: "hero", look, ancestry }))
}

beforeAll(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
})
afterAll(() => {
  vi.unstubAllGlobals()
})

describe("walking hero and saved character conditions", () => {
  it("packs seven portrait choices followed by nose, marks, brows, lips and accessory", () => {
    const look = walkingLook(body, scholar.skinTone, scholar.hair, scholar.palette, scholar.eyes, "31023")
    expect(look).toBe("130321231023")
    const change = editWalkingLook("222000000000", look)
    expect(change).toEqual({
      skinTone: "Warm beige",
      hair: "Silver",
      palette: "Forest sage",
      body: { build: "compact", hairStyle: "slicked", eyeShape: "round" },
      eyes: "Violet",
      details: "31023",
    })
  })

  it("preserves studio-only choices when the player changes a single accessory", () => {
    const studio = { ...body, build: "statuesque", hairStyle: "half-up" } as const
    const look = walkingLook(studio, "Olive", "White-gold", "Moonlit silver", "Warm brown", "12301")
    const change = editWalkingLook(look, look.slice(0, 11) + "3")
    expect(change).toStrictEqual({
      skinTone: undefined,
      hair: undefined,
      eyes: undefined,
      palette: undefined,
      body: {},
      details: "12303",
    })
    expect({ ...studio, ...change?.body }).toEqual(studio)
  })

  it("replaces only the old metadata and reopens all twelve digits, ancestry and role", () => {
    const conditions = encodeCharacterMeta(["Blessed", "__quest:lantern"], {
      ...scholar,
      harborLook: "012",
    })
    const updated = { ...scholar, harborLook: "130321231023" }
    const saved = encodeCharacterMeta(conditions, updated)
    expect(saved.filter((value) => value.startsWith(CHARACTER_META_PREFIX))).toHaveLength(1)
    expect(saved).toContain("__quest:lantern")
    expect(visibleConditions(saved)).toEqual(["Blessed"])
    const reopened = characterMetaFromConditions(saved)
    expect(reopened).toMatchObject(updated)
    expect(heroArt(reopened?.harborLook, reopened?.appearance?.lineage)).toBe(
      heroArt(updated.harborLook, body.lineage),
    )
  })

  it("reopens missing and three-digit legacy looks without fabricating saved traits", () => {
    const old = characterMetaFromConditions(encodeCharacterMeta(undefined, scholar))
    expect(old).toMatchObject(scholar)
    expect(old?.harborLook).toBeUndefined()
    expect(heroArt(old?.harborLook)).toEqual(heroArt(defaultHarborLook))
    const legacy = characterMetaFromConditions(encodeCharacterMeta([], { ...scholar, harborLook: "302" }))
    expect(legacy?.harborLook).toBe("302")
    expect(heroArt(legacy?.harborLook)).toEqual(heroArt("302000000000"))
  })

  it("discards malformed sprite data at both boundaries and keeps the rest of the character", () => {
    for (const value of ["", "03", "004", "3030", "01230123012", "01230123012x", "0".repeat(13), null, 123]) {
      const raw = CHARACTER_META_PREFIX + JSON.stringify({ ...scholar, harborLook: value })
      const loaded = characterMetaFromConditions([raw])
      expect(loaded).toMatchObject(scholar)
      expect(loaded?.harborLook).toBeUndefined()
      if (typeof value === "string") {
        const [encoded] = encodeCharacterMeta([], { ...scholar, harborLook: value })
        expect(encoded).not.toContain('"harborLook"')
        expect(editWalkingLook("130321231023", value)).toBeNull()
        expect(heroArt(value)).toBe(heroArt())
      }
    }
    expect(walkingLook(body, "Warm beige", "Silver", "Forest sage", "Violet", "xxx")).toBe("130321200000")
  })

  it("maps each picker group to its own digit and a visible change to the walking hero", async () => {
    const controls = [
      "Skin", "Hair", "Cloak", "Build", "Hairstyle", "Eye shape", "Eye color",
      "Nose", "Marks", "Brows", "Lips", "Accessory",
    ]
    const mount = document.body.appendChild(document.createElement("div"))
    const root = createRoot(mount)
    const onChange = vi.fn()
    const value = "012012012012"
    try {
      await React.act(async () => {
        root.render(React.createElement(SpritePicker, { value, onChange }))
      })
      const groups = Array.from(mount.querySelectorAll("fieldset"))
      expect(groups).toHaveLength(controls.length)
      for (const [i, name] of controls.entries()) {
        const group = groups.find((node) => node.querySelector("legend")?.textContent?.split(" · ")[0] === name)
        const input = group?.querySelector<HTMLInputElement>('input[value="3"]')
        expect(input, name).toBeTruthy()
        await React.act(async () => input!.click())
        const expected = value.slice(0, i) + "3" + value.slice(i + 1)
        expect(onChange, name).toHaveBeenNthCalledWith(i + 1, expected)
        expect(heroArt(expected) !== heroArt(value), name).toBe(true)
      }
    } finally {
      await React.act(async () => root.unmount())
      mount.remove()
    }
  })

  it("distinguishes every ancestry and keeps the three NPCs independent of hero customization", () => {
    const look = "130321231023"
    expect(new Set(LINEAGES.map((lineage) => heroArt(look, lineage))).size).toBe(LINEAGES.length)
    const actors = ["ysra", "orren", "mara"] as const
    const silhouettes = [heroArt(look)]
    for (const actor of actors) {
      const npc = renderToStaticMarkup(React.createElement(HarborSprite, { actor }))
      expect(renderToStaticMarkup(React.createElement(HarborSprite, { actor, look, ancestry: "fae" }))).toBe(npc)
      silhouettes.push(npc)
    }
    const shapes = silhouettes.map((svg) => svg.match(/ d="[^"]+"/g)?.join(""))
    expect(new Set(shapes).size).toBe(4)
  })
})
