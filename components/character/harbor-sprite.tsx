"use client"

import { useId, useMemo } from "react"
import { ChevronDown } from "lucide-react"
import styles from "./harbor-sprite.module.css"

type Actor = "hero" | "ysra" | "orren" | "mara"
type Shade = readonly [name: string, shadow: string, mid: string, light: string]

// Saved in skin, hair, cloak order. Keep the four indices stable across editions.
export const defaultHarborLook = "110"
const swatches = [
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

function normalize(value?: string) {
  return typeof value === "string" && /^(?:[0-3]{3}|[0-3]{12})$/.test(value)
    ? value
    : defaultHarborLook
}

// The illustrated map and the older sprite picker share the same saved swatches.
export function harborPalette(value?: string) {
  const look = normalize(value).padEnd(12, "0")
  return { ink: palette(look), details: look.split("").map(Number) }
}

function palette(look: string): Record<string, string> {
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

// Each plate is placed at its own origin on a 32 × 42 transparent grid.
type Plate = readonly [x: number, y: number, rows: string]

const boots: Plate = [
  7,
  28,
  `
...#######.######.
...#nnn::##:nnN:#.
...#Nnn::##::nn:#.
...#nnn::#.#:nnN:#
...#:nn:#..#:nnN:#
..##BBbb#..##BBbb#
..#Bgobb#...#bgob#
..#bBb:#....#bBb:#
..#bBb:#....#bbB:#
..#:bb:#....#:bB:#
..#n:::##...#::n:##
..#::nnnB#..#:::nnB#
..########..########`,
]

const cape: Plate = [
  1,
  12,
  `
..........#########
.........#C******CC#
........#**CCCCCCcCc#
.......#*CCCccccccccc#
.......#CCccccccccccc#
......#*CccccccccccccC#
......#CCccccccccccccC#
.....#*CCccccccccccccC#
.....#CCcccccccccccccC#
....#*CCccccccccccccccC#
....#CCCccccccccccccccC#
...#*CCcccccccccccccccC#
...#CCcCccccccccccccccC#
..#*CCcCccccccccccccccC#
..#CCcCCccccccccccccccC#
.#*CCcCCcccccccccccccccC#
.#CCcCCccccccccccccccccC#
#*CCcCCccccccccccccccccC#
#*CcCCccccccccccccccccccC#
.#GCCccCCCccccccccccccccg#
..#oGCCccCCCCccccCCcccgG#
...##oGGGCCCCccCCCggGG##
.....###oGGGGGGGGo####
........##########`,
]

const coat: Plate = [
  7,
  12,
  `
......######....
....##CS+Ssc##..
...#*CCCwwCC*C#.
..#*CCccGgCCCC*#
..#CC*Cg!GG*CCc##
.#CCcCCngonCCccC#
.#Ccn#C:wWnCc#nC#
.#nn:#c:nwnCc#nn#
.#Nn:#::ngBn:#nnN#
.#Nn:#:nBBwn:#:nn#
#:nn:#BBbnwn:#:nN#
#BbgB#n::nWn:#Bgb#
#:bB:#bBBgGbb#bbB#
#sSS+#goBGoGB#s+S#
.#sS##C:nwWn:##sS#
..###*CnnwWnnC####
....#CC:nwwn:cC#
...#*Cc:nwWn:cC#
...#CCcnnwWnncCC#
...#CCcnw##wnccC#
...#gcCw#..#wcCg#
....#gg#....#gg#`,
]

const face: Plate = [
  10,
  3,
  `
...#######...
..#hHHH^^H#..
.#hHH^^HHHH#.
.#hHHHs+HHHh#
.#hHHs++S+SH#
.#hHhS++S+SS#
.#hhS##SSS#S#
.#sHSW#S+S#S#
.#ssSSSS++SS#
..#hsSSSbbS#.
...#hsSS+S#..
.....#sss#...`,
]

// The hero's head is engraved at twice the body resolution. Both previews
// use this plate, so little details survive in the enlarged portrait.
const portrait: Plate = [
  4,
  3,
  `
......############....
....##hhhhhhhhhhhh##..
...#hhHHHHHHHHHHHhhh#.
..#hhHHHHH^^^HHHHHHhh#
..#hHHHhhhSSSSShhHHhh#
..#HHHhsSS++++++SSshh#
..#HHhsSS++++++++SSSs#
..#HhsSSS++++++++SSSs#
..#hhSSSS++++++++SSSs#
..#hsSSSS++++++++SSSs#
.##hsSSSSS++++++SSSSs#
#sSsSSSSSS++++++SSSSs#
#s+SSSSSSSSS+++SSSSSs#
#ssSSSSSSSSS+++SSSSSs#
.#ssSSSSSSSS+++SSSSSs#
..##sSSSSSSSSSSSSSSs#.
...#sSSSSSSS+++SSSSs#.
...#ssSSSSSSSSSSSSs#..
....#ssSSSSSSSSSSss#..
.....#ssSSSSS++Sss#...
......##ssSSSSSs##....
........##sssss#......
........#sssSSs#......`,
]

const hairstyles: Plate[] = [
  [
    0,
    0,
    `
............#########.........
..........##HH^^^^HHH##.......
........##H^^^^HHH^^HHH##.....
.......#H^^HHHHHHHHH^^HHH#....
......#HHHHHHHhhhhHHHH^^HH#...
....##HHhhHHH^^^^HHhhHHHHH#...
...#H^^hhhHHHHHHHHh..hhHHHh#..
..#HHHHhHHH^^HHHhh.....hHHh#..
..#HhhHHH^^HHhhh........hhH#..
..##hhHHHHHhh............#h#..
...#hHHH^Hh...............##..
...#hHH^Hhh...................
..#hHHHHhh....................
..#hHhHhh.....................
..#hhHHh......................
..#hHHh.......................
.#HH^h........................
#HHHhh........................
#hhHhh........................
.#hHHh........................
..#hHHh.......................
..#hHhh.......................
.#HHhh#.......................
#H^Hh#........................
#HHh#.........................
.###..........................`,
  ],
  [
    2,
    0,
    `
.........#########........
......###^^HH^^HHH##......
....##H^^HHHhHH^^hHH##....
...#HhHHHhhHHHhhHHHHHH#...
..#^HHhhh^^hhHHH^HHhhHH#..
..#HHhgHHHHhhHHhhHHHggHh#.
..#hggHH^HHHhhHHHHggHHHh#.
..#HHHHHHHHgggggggHHHHHh#.
..#H^HHhhhh..........hhh#.
..#HHhhh..................
..#hHHh...................
..#HHhh...................
..#hHhh...................
..#hhh....................
..#hH#....................
..#Hh#....................
..#hh#....................
.#H^H#....................
.#HHh#....................
..#hh#....................
.#H^H#....................
.#HHh#....................
..#hh#....................
..#gg#....................
..#Hh#....................
...##.....................`,
  ],
  [
    5,
    1,
    `
......###########......
....##HH^^HHH^^HH##....
..##^HHH^HHHHHHHHHH##..
.#HHHhHH^HH^HHHHHHHHH#.
.#HHhhhHHHHHHHhhhHHHH#.
#HHhhhHHHHhhhhh..hhhH#
#HHhhHhhh..........#h#
#hhHHhh.............##
#HHHhh................
#hHhh.................
#hh#..................
#hh#..................
.##...................`,
  ],
  [
    0,
    0,
    `
.......####..####.#####.......
.....##H^^H##HHHH#H^^HH##.....
....#HHHHHHHHH^^HHHHHHHHH#....
...#H^^HhhhHHHHHHHHhhhHHh###..
...#HHhhHHHhHHHhh^^HHHHhhH^H#.
.##hHHH^HHHHHhhHHHHHhhHHHHHH#.
#H^HHhHHHhhhHHHHHHhhHHHHhhHh#.
#HHHhhHHHhHHHHhhHhHHhhHHHHHh#.
.##H^HHHhhHhHHh.hhHHh.hHHhH##.
.#HHHHhhHHHh.hh....h.....hHH#.
.#HHhHHHHhh..............#Hh#.
.##hH^^Hhh...............#h#..
#H^HHHHhh................#h#..
#HHhhHHh.................##...
.##HhHh.......................
..#H^H#.......................
.##HHh#.......................
.HHhhh#.......................
#HhhHHh#......................
##hH^HH#......................
..#HHh#.......................
...###........................`,
  ],
]

const eyes: Plate[] = [
  [
    9,
    13,
    `..####....###..
.WW#ee#..W#ee#.
..W#ee....#ee..
...ss.....ss...`,
  ],
  [
    9,
    13,
    `.####.....###..
#WW!ee#..W!ee#.
#WW#ee#..W#ee#.
.WW#ee...W#ee..
..sss.....ss...`,
  ],
  [
    8,
    13,
    `##.............##
.#####.....####..
..WW#ee#..W#ee...
....#ee....#ee...`,
  ],
  [
    9,
    13,
    `.eeeee...eeeee.
eWW!!ee.eW!!ee.
.eeWWe...eWWe..
..eee.....ee...`,
  ],
]
const brows: Plate[] = [
  [9, 11, "hhhhhh....hhhh."],
  [9, 10, ".hhh.......hh..\nh...hh....h..h."],
  [9, 10, "hhhhhh....hhhhh\nhhhhhhh...hhhhh"],
  [9, 10, "hhh..........hh\n..hh......hh...\n....hh...hh...."],
]
const noses: Plate[] = [
  [16, 15, "s+..\ns+..\ns++s\n.ss."],
  [15, 16, ".s++..\ns+++Ss\n.ssSs."],
  [16, 14, "s+...\ns++..\nsS+..\nsS++s\n.sss."],
  [16, 16, "..++\nss++\n.sss"],
]
const mouths: Plate[] = [
  [14, 20, ".blllb.\n..Lll.."],
  [14, 19, ".ll.ll.\nlllllll\n.bLLlb."],
  [14, 19, "b.....b\n.llWll.\n..lll.."],
  [14, 19, "..l.ll.\nblllllb\n.llLll."],
]
const marks: Plate[] = [
  [0, 0, ""],
  [9, 17, "b.b..b.....b.b.\n.b.b.b.b.b..b.."],
  [9, 11, "...L\n...L\n..L.\n..L.\n.L..\n.L..\nL...\nL..."],
  [8, 16, "..U...........U.\n.uUu.........uUu\n..U...........U.\n.U...........U.."],
]
const ornaments: Plate[] = [
  [0, 0, ""],
  [3, 16, "..GG..\n.ggog.\nGG..gg\ngG..go\nog..go\n.gggg."],
  [
    6,
    6,
    "g.................g.\n.Gggg.........gggG..\n.....gGggGggGg......\n........g!g.........\n.........G..........",
  ],
  [
    6,
    12,
    "..gggGgggg..ggggGgg.\nggg......g..g.....g.\n..g......gggg.....g.\n..g......g..g.....g.\n..o......o..o.....o.\n...ogggoo....oggoo..",
  ],
]
const ears: Plate = [
  0,
  10,
  `##...........................##
#+##.......................##+#
.#++##...................##++#.
.#S+++##................#++S#..
..#SSssS................sSS#...
...#ssSS................ss#....
....###..................#.....`,
]
const ancestryPlates: Record<string, Plate[]> = {
  "high-elf": [ears],
  "half-vampire": [ears, [15, 20, "W...W"]],
  fae: [ears, [12, 7, "U....U\n.u..u.\n..UU.."]],
  tiefling: [
    [
      1,
      0,
      `..##....................##..
.#o#....................#o#.
#Gg#....................#gG#
#ggg#..................#ggg#
.#gog#................#gog#.
.#oogG##............##Ggoo#.
..##oggg#..........#gggo##..
....####............####....`,
    ],
  ],
  shadowborn: [[14, 6, "..u..\n.uUu.\nuU!Uu\n.uUu.\n..u.."]],
  celestial: [
    [
      3,
      0,
      "....gGGGG!GGGG!GGGGg....\n.ggGo..............oGgg.\ngG....................Gg\n.ogggGgGggggggGgGgggggo.",
    ],
  ],
}

const captain: Plate = [
  5,
  1,
  `
.........######.....
.......##Nnnnn:##...
......#Nnn:::g:::###
..###.##n::gG!g:ngG#
..#Gg###NNn:Gg:nGo#
...#oGGggggGGGGg:#
....##:::nnn::::##
.....#hHhh........
....#hHHh.........
....#hHh..........
...#h^Hh.G........
...#hH#h.g........
....#gh...Rr......
...#hHh#rRRRRrrr..
...#hHh##rRRrRRr..
....#G#..rrr.......
....#H#..r.........`,
]

const astronomer: Plate = [
  9,
  1,
  `
......###......
....##H^^###...
...#^HHH^^HH#..
..#^^HHHHHH^^#.
..#HhhHHhHHHh#.
..#^HHhh....h#.
..#Hhh.......#.
..#^H..........
..#H.ogggg.ggg.
..#H.g.#.ggg#g.
...hh.ggg..gg..
...#hHh....h#..
....#hHHhhHH#..
.....#hH^^H#...
......##Hh#....
........##.....`,
]

const astrolabe: Plate = [
  21,
  17,
  `
....!....
...gGg...
..g.G.g..
.G..G..g.
gGGG!GGGg
.g..G..g.
..g.G.G..
...gGg...
...#o#...
..#S+S#..
..#sSs#..`,
]

const keeper: Plate = [
  8,
  0,
  `
....####........
...#H^^H#.......
..#H^^HHh###....
..#HHhggGg^^#...
...#gGH^^HHHH#..
..#hH^HHhHH^^h#.
..#HHHh...hHHH#
..#^Hh......hH#
..#^H.........#
..#Hh..........
..#hh..........
..#H.G.........
..#h.o.........
...#...........`,
]

const apron: Plate = [
  7,
  17,
  `
.....wWWw.wW....
.....wWwwwwW....
.....wWWwwWw....
.....wwWWWww....
.....wWwwWww....
.....wwwwwwW....
.....bBbgGgB....
.....BbBggoB....
.....wWwwWWw....
....wwWwWWwww...
....wWWwbBBbw...
....wWwwbggbw...
...wwWwwbbbbww..
...wWWwwwwwwwW..
...wwwwWWWwwww..
...CcCcCCCcCcCC.
..CccCcCCCcCccCC
..gggoggGGgggggg`,
]

const handbell: Plate = [
  2,
  24,
  `
....#g#..
....#G#..
....#o#..
...#gGg#.
..#oG!gg#
..#ogGgo#
.#ogGgggo#
.#GGGGGGG#
..###o###.
....#g#...`,
]

// Collapse horizontal runs into one path per ink once, even on a busy map.
export function engrave(...layers: Plate[]) {
  const grid = Array.from({ length: 42 }, () => Array<string>(32).fill("."))
  for (const [left, top, rows] of layers) {
    rows
      .trim()
      .split("\n")
      .forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] !== ".") grid[top + y][left + x] = row[x]
        }
      })
  }
  const inks: Record<string, string> = {}
  grid.forEach((line, y) => {
    for (let x = 0; x < line.length; ) {
      const start = x
      const key = line[x++]
      while (x < line.length && line[x] === key) x++
      if (key !== ".") {
        inks[key] = (inks[key] ?? "") + `M${start} ${y}h${x - start}v1H${start}Z`
      }
    }
  })
  return Object.entries(inks)
}

const portraits = {
  hero: engrave(cape, boots, coat),
  ysra: engrave(cape, boots, coat, face, captain),
  orren: engrave(cape, boots, coat, face, astronomer, astrolabe),
  mara: engrave(cape, boots, coat, face, keeper, apron, handbell),
}
const uniforms = { ysra: "200", orren: "031", mara: "332" }

function paint(paths: ReturnType<typeof engrave>, ink: Record<string, string>) {
  return paths.map(([key, path]) => (
    <path key={key} d={path} fill={ink[key]} className={key === "!" ? styles.glint : undefined} />
  ))
}

function HeroFace({ look, ancestry }: { look: string; ancestry?: string }) {
  const layers = useMemo(() => {
    const digit = look.padEnd(12, "0").split("").map(Number)
    const heritage =
      ancestry && Object.hasOwn(ancestryPlates, ancestry) ? ancestryPlates[ancestry] : []
    return engrave(
      portrait,
      hairstyles[digit[4]],
      eyes[digit[5]],
      noses[digit[7]],
      marks[digit[8]],
      brows[digit[9]],
      mouths[digit[10]],
      ...heritage,
      ornaments[digit[11]],
    )
  }, [look, ancestry])
  return <>{paint(layers, palette(look))}</>
}

const bodies = [
  "translate(0 0)",
  "translate(3 0) scale(.8 1)",
  "translate(-1 0) scale(1.14 1)",
  "translate(0 5.33) scale(1 .87)",
]

export function HarborPortrait({ look, ancestry, width = 132 }: {
  look: string
  ancestry?: string
  width?: number
}) {
  return (
    <svg width={width} height={Math.round(width * 29 / 35)} viewBox="-2 -1 35 29"
      shapeRendering="crispEdges" focusable="false" aria-hidden="true">
      <HeroFace look={normalize(look)} ancestry={ancestry} />
    </svg>
  )
}

export function HarborSprite({
  actor,
  look,
  ancestry,
  size = 84,
}: {
  actor: Actor
  look?: string
  ancestry?: string
  size?: number
}) {
  const style = actor === "hero" ? normalize(look) : uniforms[actor]
  const silhouette = Number(style[3] ?? 0)
  return (
    <svg
      className={styles.sprite}
      viewBox="0 0 32 42"
      width={(size * 32) / 42}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <g transform={bodies[silhouette]}>{paint(portraits[actor], palette(style))}</g>
      {actor === "hero" && (
        <g
          transform={`translate(${silhouette === 2 ? 9 : 8} ${silhouette === 3 ? 5 : 1}) scale(.5)`}
        >
          <HeroFace look={style} ancestry={ancestry} />
        </g>
      )}
    </svg>
  )
}

const presets = [
  ["Lantern", "110000000000"],
  ["Pearl", "231111131031"],
  ["Gale", "302222211122"],
  ["Dusk", "023333332303"],
] as const

const sections = [
  {
    title: "Build and hairstyle",
    rows: [
      [3, "Build", ["Athletic", "Willowy", "Soft", "Compact"]],
      [4, "Hairstyle", ["Loose waves", "Braided crown", "Slicked", "Wild curls"]],
    ],
  },
  {
    title: "Eyes and brows",
    rows: [
      [5, "Eye shape", ["Almond", "Round", "Upturned", "Glowing"]],
      [6, "Eye color", ["Green", "Amber", "Violet", "Storm grey"]],
      [9, "Brows", ["Straight", "Arched", "Bold", "Slanted"]],
    ],
  },
  {
    title: "Features and accessories",
    rows: [
      [7, "Nose", ["Straight", "Rounded", "High bridge", "Upturned"]],
      [8, "Marks", ["None", "Freckles", "Scar", "Moonlit markings"]],
      [10, "Lips", ["Soft", "Full", "Smile", "Deep tint"]],
      [11, "Accessory", ["None", "Hoop", "Circlet", "Glasses"]],
    ],
  },
] as const

export function SpritePicker({
  value,
  onChange,
  ancestry,
}: {
  value: string
  onChange: (look: string) => void
  ancestry?: string
}) {
  const id = useId()
  const look = normalize(value)
  const full = look.padEnd(12, "0")
  const change = (index: number, n: number) => {
    const source = index < 3 ? look : full
    onChange(source.slice(0, index) + n + source.slice(index + 1))
  }
  return (
    <details className={styles.picker}>
      <summary>
        <HarborSprite actor="hero" look={look} ancestry={ancestry} size={48} />
        <span>Change appearance</span>
        <ChevronDown size={17} aria-hidden />
      </summary>
      <div className={styles.preview}>
        <HarborSprite actor="hero" look={look} ancestry={ancestry} size={105} />
        <HarborPortrait look={look} ancestry={ancestry} />
      </div>
      <details name={id + "-sections"} className={styles.section}>
        <summary>
          <span>Try a preset</span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <div className={styles.presets}>
          {presets.map(([name, code]) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === full}
              onClick={() => onChange(code)}
            >
              <HarborSprite actor="hero" look={code} ancestry={ancestry} size={58} />
              {name}
            </button>
          ))}
        </div>
      </details>
      {swatches.map(({ label, colors }, index) => (
        <fieldset key={label}>
          <legend>
            {label} <span>· {colors[Number(look[index])][0]}</span>
          </legend>
          <div className={styles.row}>
            {colors.map(([name, shade, mid, light], n) => (
              <label key={name}>
                <input
                  type="radio"
                  name={id + label}
                  aria-label={name + " " + label.toLowerCase()}
                  value={n}
                  checked={n === Number(look[index])}
                  onChange={() => change(index, n)}
                />
                <span
                  className={styles.swatch}
                  style={{ background: mid, borderLeftColor: shade, borderTopColor: light }}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {sections.map(({ title, rows }) => (
        <details key={title} name={id + "-sections"} className={styles.section}>
          <summary>
            <span>{title}</span>
            <ChevronDown size={17} aria-hidden />
          </summary>
          {rows.map(([index, label, values]) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              <div className={`${styles.row} ${styles.traits}`}>
                {values.map((name, n) => (
                  <label key={name}>
                    <input
                      type="radio"
                      name={id + label}
                      value={n}
                      checked={n === Number(full[index])}
                      onChange={() => change(index, n)}
                    />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </details>
      ))}
    </details>
  )
}
