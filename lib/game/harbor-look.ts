import type { CharacterAppearance } from "./appearance"

// The larger portrait studio has more swatches than a walking sprite can
// distinguish. Keep the full selection unless the player edits that feature.
const skin = ["Porcelain", "Warm beige", "Deep bronze", "Rich mahogany"]
const colors = ["Raven black", "Copper", "Golden", "Silver"]
const cloak = ["Forest sage", "Midnight jewel", "Sunset ember", "Rose gold"]
const builds = ["athletic", "willowy", "soft", "compact"] as const
const cuts = ["loose-waves", "braided-crown", "slicked", "wild-curls"] as const
const shapes = ["almond", "round", "upturned", "glowing"] as const
const irises = ["Green", "Amber", "Violet", "Storm grey"]
const index = (options: readonly string[], value: string, fallback = 0) =>
  options.includes(value) ? options.indexOf(value) : fallback

export function walkingLook(
  body: CharacterAppearance,
  skinTone: string,
  hair: string,
  palette: string,
  eyes: string,
  details: string,
) {
  return [
    index(skin, skinTone, 1),
    index(colors, hair, hair === "White-gold" ? 3 : hair === "Chestnut" ? 0 : 1),
    index(cloak, palette, 1),
    index(builds, body.build),
    index(cuts, body.hairStyle, 1),
    index(shapes, body.eyeShape),
    index(irises, eyes, 1),
    /^[0-3]{5}$/.test(details) ? details : "00000",
  ].join("")
}

export function editWalkingLook(previous: string, next: string) {
  if (!/^[0-3]{12}$/.test(next)) return null
  const at = (i: number) => Number(next[i])
  return {
    skinTone: previous[0] === next[0] ? undefined : skin[at(0)],
    hair: previous[1] === next[1] ? undefined : colors[at(1)],
    palette: previous[2] === next[2] ? undefined : cloak[at(2)],
    body: {
      ...(previous[3] !== next[3] ? { build: builds[at(3)] } : {}),
      ...(previous[4] !== next[4] ? { hairStyle: cuts[at(4)] } : {}),
      ...(previous[5] !== next[5] ? { eyeShape: shapes[at(5)] } : {}),
    },
    eyes: previous[6] === next[6] ? undefined : irises[at(6)],
    details: next.slice(7),
  }
}
