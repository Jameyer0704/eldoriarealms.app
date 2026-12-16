type Shade = readonly [name: string, shadow: string, mid: string, light: string]

// Saved in skin, hair, cloak order. Keep the four indices stable across editions.
export const defaultHarborLook = "110"
export const swatches = [
  {
    label: "Skin",
    colors: [
      ["Fair", "#c98172", "#f2b994", "#ffdbb8"],
      ["Bronze", "#a65746", "#d58359", "#ffb97c"],
      ["Umber", "#763732", "#a9593d", "#e99862"],
      ["Deep brown", "#47232b", "#794036", "#bb7552"],
    ],
  },
  {
    label: "Hair",
    colors: [
      ["Black", "#151525", "#312843", "#70607a"],
      ["Copper", "#622237", "#b64531", "#ff9543"],
      ["Honey", "#864829", "#df8c37", "#ffda80"],
      ["Silver", "#384467", "#8fabc3", "#e2f2fb"],
    ],
  },
  {
    label: "Cloak",
    colors: [
      ["Tide teal", "#064255", "#088888", "#5ae5bf"],
      ["Amethyst", "#361f5d", "#764ba8", "#cfa4f3"],
      ["Amber", "#823824", "#cf681f", "#ffbf54"],
      ["Rose", "#611e40", "#ae385c", "#ff8982"],
    ],
  },
] as const satisfies readonly { label: string; colors: readonly Shade[] }[]

export function normalize(value?: string) {
  return typeof value === "string" && /^(?:[0-3]{3}|[0-3]{12})$/.test(value)
    ? value
    : defaultHarborLook
}

// The illustrated map and the older sprite picker share the same saved swatches.
export function harborPalette(value?: string) {
  const look = normalize(value).padEnd(12, "0")
  return { ink: palette(look), details: look.split("").map(Number) }
}

export function palette(look: string): Record<string, string> {
  const [, s, S, face] = swatches[0].colors[Number(look[0])]
  const [, h, H, hair] = swatches[1].colors[Number(look[1])]
  const [, c, C, silk] = swatches[2].colors[Number(look[2])]
  return {
    s,
    S,
    "+": face,
    h,
    H,
    "^": hair,
    c,
    C,
    "*": silk,
    "#": "#080e21",
    ":": "#162339",
    n: "#274263",
    N: "#527894",
    b: "#582c32",
    B: "#a15a39",
    o: "#9f612a",
    g: "#f8b64e",
    G: "#ffe19a",
    w: "#cfb995",
    W: "#fff2ce",
    r: "#9a2e3e",
    R: "#ff5a40",
    u: "#51caca",
    U: "#aef6f0",
    "!": "#ffffff",
    e: ["#38b782", "#ffac1d", "#bd6cff", "#79bde9"][Number(look[6] ?? 0)],
    l: ["#9e463e", "#bd4f48", "#ae424b", "#67203b"][Number(look[10] ?? 0)],
    L: "#ffaaa0",
  }
}

