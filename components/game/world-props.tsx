"use client"

import { HarborSprite, engrave } from "@/components/character/harbor-sprite"
import styles from "./world-props.module.css"

const inks: Record<string, string> = {
  "#": "#060f22",
  ":": "#1a2942",
  n: "#325578",
  N: "#7097b1",
  i: "#abd5e5",
  I: "#ebfcff",
  b: "#582c32",
  B: "#a35337",
  o: "#9d5a25",
  g: "#f3a73c",
  G: "#ffdb7c",
  w: "#c59b6c",
  W: "#ffeac0",
  "!": "#ffffff",
  d: "#711e3b",
  r: "#bd3450",
  R: "#ff7472",
  t: "#11464b",
  u: "#1a9393",
  U: "#86e7cb",
  m: "#462559",
  p: "#9051a7",
  P: "#e5a7fc",
  c: "#332043",
  s: "#ad5d45",
  S: "#edab8a",
  "+": "#ffdbb8",
}

const tints = [
  ["d", "r", "R"],
  ["t", "u", "U"],
  ["m", "p", "P"],
  ["o", "g", "G"],
  [":", "n", "i"],
] as const

function hash(text: string) {
  let number = 0
  for (const char of text) number = (Math.imul(number, 31) + char.charCodeAt(0)) >>> 0
  return number
}

function pigment(art: ReturnType<typeof engrave>, tint = 0) {
  return art.map(([key, d]) => {
    const color = tints[tint]["xyz".indexOf(key)] ?? key
    return (
      <path d={d} key={key} fill={inks[color]} className={key === "!" ? styles.glint : undefined} />
    )
  })
}

// Row-major cells of the six-by-six inventory painting. The final two
// cells are variants of the healing flask at index 16.
const itemCells = {
  bell: 0, leaf: 1, quill: 2, wakeglass: 3, seal: 4, clapper: 5,
  writ: 6, plate: 7, impression: 8, lens: 9, key: 10, moonKey: 11,
  blossom: 12, starling: 13, pearl: 14, finch: 15, flask: 16, tome: 17,
  jewel: 18, lantern: 19, pack: 20, armor: 21, shield: 22, blade: 23,
  bow: 24, staff: 25, hammer: 26, cloak: 27, rope: 28, lute: 29,
  bread: 30, teacup: 31, mug: 32, coin: 33,
} as const
type IconName = keyof typeof itemCells
const inventory: [RegExp, IconName, number?][] = [
  [/wakeglass/, "wakeglass"],
  [/seal of the ninth bell/, "seal"],
  [/silver clapper/, "clapper"],
  [/mirror writ/, "writ"],
  [/signature plate/, "plate"],
  [/key impression/, "impression"],
  [/lens|spyglass/, "lens"],
  [/moon key/, "moonKey"],
  [/key/, "key"],
  [/pearl fare/, "pearl"],
  [/finch/, "finch"],
  [/starling/, "starling"],
  [/blossom|petal|flower|rose\b/, "blossom"],
  [/herb|sprig|leaf|root|moss|frond|mint|bark|sage\b/, "leaf"],
  [/quill|plume|feather/, "quill"],
  [/bell\b|chime/, "bell"],
  [/pack\b|satchel|kit\b|pouch|sack|bag\b|sachet|tools|bedroll|bundle/, "pack"],
  [/potion.*healing|healing potion|elixir/, "flask", 0],
  [/antitoxin|venom/, "flask", 1],
  [/potion|oil of|vial|jar|preserves|waterskin|ink well|honey/, "flask", 2],
  [/book|ledger|journal|codex|register|diary/, "tome"],
  [/map|letter|writ|scroll|receipt|paper|note|stub|label|permit|page|card|ticket|deed/, "writ"],
  [/shield|buckler/, "shield"],
  [/armor|plate|mail|chain shirt/, "armor"],
  [/cloak|robe|sash|gown|cape|mantle|scarf|cloth|dress|tunic|coat\b/, "cloak"],
  [/axe|hammer|mace|club|crowbar/, "hammer"],
  [/bow\b|arrow/, "bow"],
  [/staff|scepter|wand|rod\b|focus|cane|switch/, "staff"],
  [/blade|sword|dagger|rapier|scimitar|knife|sickle|spear|javelin|trident|dart/, "blade"],
  [/lamp|lantern|candle|torch|flame/, "lantern"],
  [/braid|twine|rope|thread|sling|coil|cord\b|ribbon|strap|spool|chain\b|lace\b/, "rope"],
  [/gem|jewel|glass|stone|amulet|ring|bead|pin|charm|symbol|pearl|brooch|shard|crystal/, "jewel"],
  [/lute|flute|harp|lyre/, "lute"],
  [/bread|rations|cake|oat|food|fruit/, "bread"],
  [/teacup/, "teacup"],
  [/mug|cider|cup|wine|flagon|tankard/, "mug"],
  [/coin|gold|token|medal|crown/, "coin"],
  [/seal|stamp|wax/, "seal"],
]

const portraits = new Map([
  ["kael thornmantle", 0], ["kael_rivervale", 0],
  ["seraphine dumont", 1], ["sera_llerivalen", 1],
  ["lyra moonwhisper", 2], ["lyra_silvergale", 2],
])

function PaintedCell({ column, row, size }: { column: number; row: 0 | 1; size: number }) {
  return (
    <svg className={`${styles.art} ${styles.painted}`} width={size} height={size}
      viewBox={`${column * 512} ${row * 512} 512 512`} aria-hidden focusable="false">
      <image href="/images/eldoria-painted-portraits-relics.webp" width="1536" height="1024" />
    </svg>
  )
}

export function WorldItem({ name, size = 32 }: { name: string; size?: number }) {
  const key = name.trim().toLowerCase()
  const match = inventory.find(([pattern]) => pattern.test(key))
  const kind = match?.[1] ?? "pack"
  const variant = match?.[2]
  const cell = kind === "flask" && variant ? 33 + variant : itemCells[kind]
  return (
    <svg
      className={`${styles.art} ${styles.item}`}
      width={size}
      height={size}
      viewBox="0 0 1 1"
      style={{ backgroundPosition: `${(cell % 6) * 20}% ${Math.floor(cell / 6) * 20}%` }}
      aria-hidden
      focusable="false"
    />
  )
}

type Plate = Parameters<typeof engrave>[number]

const velvet: Plate = [
  6,
  14,
  `
....PpW.......WpP...
...PpppW.....WpppP..
...mpppmW...Wmpppm..
....mmmppW!Wppmmm...
.....mpcpGpGpcpm....
......mppmGmppm.....
......mmpppppmm.....
......mmpPGPpmm.....
......bgggGgggb.....
.....mpmppGppmmp....
.....pmmPpGpppmp....
....mmpPPmGmppmmp...
....mpPPmmGmmppmmp..
...mpPPmmmgmmmppmmp.
..mppPmmmmgmmmmppmm.
..mpPpmmmpGpmmmpppm.
.mPPpmmpgGgggpmmppm.
.mPpmggGGpppGGggmpm.
.pggGGpppmmmpppGGgg.
gGGPPppmmmmmmmppPPGG
mppppmmmmmmmmmmmpppm
.mmmmmmmmmmmmmmmmmm.
`,
]
const fan: Plate = [
  19,
  19,
  `
...WWGWWGWW...
..WWwGWWGwwW..
.WWGwGWWGwgWW.
..WWgwGGwgwW..
...WwggggwW...
....WgGGgW....
.....GggG.....
......oo......
......gg......`,
]
const apron: Plate = [
  10,
  17,
  `
..ww......ww.
..BW......Wo.
..oBggggggBo.
..oBBBBBBBBo.
..oBggBgggBo.
..oBBBBBBBBo.
.obbbgGgbbbbo
.BgggBooBgggB
.oBBBBBBBBBBo
.oBgGGgBBggBo
.oBoBBbBBoBBo
ooBbbbBBbBbbB
oBBBBBBBBBBBo
oBBbBbbBbBBbo
bbbbbbbbbbbbb`,
]
const mail: Plate = [
  7,
  13,
  `
...Nii.......iiN...
..iiIiiNNNNNiiIiN..
.NI!IIiIIIiII!IIiN.
.iIiNnnII!IInnNiIi.
NiiNnNiiGGGiiNnNiiN
iNNnNinnNGNnniNnNNi
nnn.NINnNGNnNIN.nnn
....NiINNGNNIiN....
....nNiINGNIiNn....
....nnNiiGiiNnn....
.....NnnNGNnnN.....
.....bbbgGgbbb.....
....nggggGggggn....
....iINnnrnNIin....
...nNINnRrrNINn....
...iNNnrRrrnNNi....
...NiinrRrrnNiN....
...NNnnrRrrnnNN....
.......Rrrr........`,
]
const lantern: Plate = [
  21,
  24,
  `
..ooo..
.og.go.
.ggggg.
ogGGGgo
.gWWWg.
.gW!Wg.
.gG!Gg.
.ogGgo.
ogGGGgo
..ogo..`,
]
const beard: Plate = [
  12,
  10,
  `
#.........#
::.......::
.:n:...:n:.
..::nn:::..
...:::::...
....###....`,
]
const folio: Plate = [
  18,
  20,
  `
.ogGGGgo
oGiiiNgo
oguunNgo
ogUGUngo
oguGunGo
oguuuNgo
ogtnnngo
oWWWWWWo
.gggggg.`,
]
const shawl: Plate = [
  8,
  14,
  `
....xx.......xx...
..xxyyyyxxxyyyyx..
.xyzzzyyyzzzyyzzy.
.xyyyyzzzyyyyxxyxx
..xxxxyyyyyyxxx...
....xyzzzyyyx.....
...xyyxyyyxx......
..xyyx.xxx........
..xzyx............
..xyx.............
.xzyx.............
.xyyx.............
.xxx..............`,
]

function costume(look: string, dye: number, ...art: Plate[]) {
  return { look, dye, art: engrave(...art) }
}

const cast = {
  seraphine: costume("201112212132", 2, velvet, fan, [
    8,
    2,
    `..Rr..G
.rGgrGo
..rrg..
...g...`,
  ]),
  kael: costume(
    "110032121301",
    0,
    beard,
    shawl,
    [
      11,
      21,
      `..........BB
........BBgg
......BBgg..
....BBgg....
..BBgG......
BBgg........`,
    ],
    [
      19,
      24,
      `WWWWWWWW
wWwwwwWw
wwWrrWww
wwwddwww
wwwwwwww`,
    ],
  ),
  theron: costume(
    "233022323200",
    0,
    beard,
    mail,
    [
      7,
      11,
      `.....i........i....
....iWi......iWi...
..iWWIi......iIWWi.
.iWIIIii....iiIIIWi
..IIiiIIiiiiIIiiII.
...iNnniIIIIinnNi..
.......iiIIii......
........nGGn.......`,
    ],
    [
      9,
      32,
      `NiIIN.....NIiiN
.iIiN.....NiIi.
.Niin.....niiN.
.NNn.......nNN.`,
    ],
  ),
  lyra: costume(
    "031110033103",
    4,
    folio,
    [
      8,
      24,
      `
.....NunUun....
.....NuuuUn....
....niUUuUin...
....nUUuuUUn...
...nNuuIIuuNn..
...nUtUiiUuNn..
..nNUtuiiuUuNn.
..nUtunUUnutUn.
.nNUunUIIUnuuNn
.nUtniIttIintUn
nNuNiIuttuiINuNn
uiIuUUttttUUuIiu`,
    ],
    [
      7,
      1,
      `..I...
.Ii...
Ii..G.
Ii....
.IiiI.
..Nii.
...G..
...i..`,
    ],
    [
      12,
      17,
      `i.......i
.i.....i.
..ii.ii..
....!....
...iUi...
....u....`,
    ],
  ),
  daren: costume(
    "312232110200",
    3,
    beard,
    apron,
    [
      7,
      15,
      `..WIi..........iIW.
.iiwW..........WwiI
.www............www
.nsS............sSn
.sS+............SSs
ssS..............Ss
sS...............sS
BoB..............Bo`,
    ],
    [
      21,
      20,
      `...iiIi...
..iN!IiN..
.iINnnnNI.
.NNn...nN.
...gB.....
...gB.....
..bBBb....
...oB.....
...oB.....`,
    ],
  ),
  isyra: costume("301102133331", 2, shawl, [
    7,
    0,
    `.......mmmm......
.....mmppppm.....
....mpPpppmpmm...
...mpppm....mpm..
..mpPm.......mpm.
.mpPm.........mpm
.mpm..........mmm
.mpm...........mm
.mpm...........mm
.mpm...........mm
..mm..mmm...mmm.m
..mm..mpppppppm.m
...m...mmmppmm..m
....m...mpmmm....
.........mm......`,
  ]),
  tavia: costume("010030121113", 1, apron, [
    18,
    17,
    `...U....i...
...uU..Ii...
...uiUuiN.Gg
....iUiNUI#g
...uUiUiIIi.
..gUiiUing..
.GUuUttgg...
gUt...g.g...
...S+++++S..
....sSSSs...`,
  ]),
  gran: costume(
    "132231313111",
    0,
    apron,
    shawl,
    [
      8,
      0,
      `....WWWwwWWW...
..WWIWWWWWIWW..
.WWwwwWwwwwWWW.
.WwwWWWWWWwwww.
.ww.........ww.
..w..........w.`,
    ],
    [
      19,
      21,
      `..W.WWW..
.WIWIIWW.
.WWWWWWW.
.ggGGGgoo
.ggogogoB
.ggogogoo
.gGGGGg..
.oooooo..`,
    ],
  ),
  miri: costume("120010100122", 1, mail, shawl, [
    15,
    18,
    `G.....G
.g...g.
..i.i..
...N...
..iIIi.
..NNiN.
....NI.`,
  ]),
  edda: costume("331210310103", 1, apron, shawl, [
    19,
    18,
    `...ggg...
..gI!ig..
..giINg..
...ggg...
....g....
....g....
....o....`,
  ]),
  neris: costume("232100300301", 4, shawl, lantern, [
    7,
    1,
    `......gggggg....
.....gGGGGGgo...
....gGGgoooogo..
..ooggggggggggoo
ogGGGGGGGGGGGGGo
..oooggggggooo..`,
  ]),
  marrow: costume("210131211121", 1, shawl, lantern),
  prior: costume("032010300103", 4, beard, shawl, folio),
  commander: costume("303030021200", 3, mail, shawl),
}

const wolf = engrave([
  0,
  16,
  `
.....................#......#...
....................#i#....#i#..
....................#iN####Ni#..
....................#NiiiIiiN#..
....................#iNIIINnN#..
.....##............#NiNnIiN#N#..
....#ii###........#iNNngNIIGi##.
...#iNNNnn########iNnIiIiiiIII:#
..#iNnnNiiIIiiiiiiNNiIINNnNnn##
..#Nn##iiiNNNNNiNNnNiiIIIIiN#..
.#Nn#..#NnNNNNNNNnogggGgggo#...
.#n#..#iNNnnnNNnnnoiNIGii#.....
.#:...#nniNNnnnnnnnNII!i#......
.#....#nNNnNnNNNiiIIIIiN#......
......#NiNNnNiiiIiiNNiiN#......
......#NnNN#N#####iN#NNn#......
......#nNN##n#...#iN#.NN#......
.....#Nnn#.#n#...#iN#.#n#......
.....#Nn#..#n#...#iN#.#n#......
....#Nn#...#n#...#iN#.#n#......
....#nN#...#n#...#iN#.#n#......
....#nN#...#n#...#iN#.#n#......
....#iIi#..#Ni#..#iIi##Ni#.....
....#####..####..#########.....`,
])

function costumeFor(key: string) {
  const first = key.split(/[^a-z]/)[0]
  const role =
    first === "sera" ? "seraphine" : first === "innkeeper" || first === "tavern" ? "gran" : first
  return Object.hasOwn(cast, role) ? cast[role as keyof typeof cast] : undefined
}

export function companionLook(name: string) {
  const key = name.trim().toLowerCase()
  return costumeFor(key)?.look ?? hash(key).toString(4).padStart(12, "0").slice(-12)
}

function character(name: string) {
  const key = name.trim().toLowerCase()
  const first = key.split(/[^a-z]/)[0]
  if (first === "ysra" || first === "mara" || first === "orren")
    return <HarborSprite actor={first} size={42} />
  if (first === "ashfang" || key === "companion_wolf") return pigment(wolf)
  const outfit = costumeFor(key)
  if (!outfit) {
    return <HarborSprite actor="hero" look={companionLook(key)} size={42} />
  }
  return (
    <>
      <HarborSprite actor="hero" look={outfit.look} size={42} />
      {pigment(outfit.art, outfit.dye)}
    </>
  )
}

export function WorldCompanion({ name, size = 84 }: { name: string; size?: number }) {
  const column = portraits.get(name.trim().toLowerCase())
  if (column !== undefined) return <PaintedCell column={column} row={0} size={size} />
  return (
    <svg
      className={styles.art}
      width={(size * 32) / 43}
      height={size}
      viewBox="0 0 32 43"
      shapeRendering="crispEdges"
      aria-hidden
      focusable="false"
    >
      <g className={styles.actor}>{character(name)}</g>
    </svg>
  )
}
