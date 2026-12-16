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

function icon(rows: string) {
  const lines = rows.trim().split("\n")
  const width = Math.max(...lines.map((line) => line.length))
  return engrave([Math.floor((18 - width) / 2), Math.floor((18 - lines.length) / 2), rows])
}

// Miniatures share one indexed palette, with x/y/z reserved for the enamel.
const objects = {
  bell: icon(`
.....oGgo......
.....g..g......
.....oggo......
....gGGGgo.....
...ogWWGGgo....
..ogW!GGGgoo...
..ogWGggggoo...
..ogWGgggggo...
..ogWGgggggo...
.ogGGGgggggoo..
ogggGGGGGGgggo.
gGGGGGGGGGGGGGo
..ooooooooooo..
......gGg......
......ogo......`),
  leaf: icon(`
............UU.
..........UUuu.
.........UuUut.
..UU....UuUutt.
..uUU...uUutt..
..uuUU.tUutt...
..tuUU.tut.....
...tuuut...UUUU
....tuUt.UUuuut
.....tUuUuutt..
.....uUtttt....
....uUt........
...uUt.........
..uu...........`),
  quill: icon(`
...........zzzy
.........zWzxyy
.......zzWzxyyy
......zWWzxzyyx
......zWzxzyyx.
....zWWzxzyx...
....zWzxzzzy...
...zWzxzyyx....
...zzxzyx......
...gzzyx.......
..og...........
.og............
go.............`),
  wakeglass: icon(`
.......gg.......
......g..g......
.....oGGGgo.....
....ogIIIIgo....
...gIiiIUUUug...
..gIiIInUutuug..
..oI!Inutttuug..
..oIiiinuutuug..
..onIiiIiiiUug..
...oNnIIIiUuo...
...gouuUUtuog...
....gooGGoog....
......gUg.......
......oIo.......
.......g........`),
  seal: icon(`
......ooo.......
....ogGGGgo.....
..ogGRrrrRGo....
.ogRrrGGrdrgo...
.GRrrgGGgrdrG...
oGrrgG!Ggodrgo..
ogrdgGWGgodrgo..
ogrdgGGggodddo..
oorgGGGGggordo..
.ordddggdddro...
..ogRrrrdogo....
...oogggoo......
...rRrd.drrd....
..rRrrd.drRrd...
..rr.dd.d..rd...
..r..d.....dd...`),
  clapper: icon(`
......NiiN......
.....Ni..iN.....
.....N!..in.....
......NiiN......
......oggo......
.......IN.......
.......IN.......
.......iN.......
.......iN.......
......gGgo......
.....NIIIiN.....
....NI!Iiinn....
....NiIiiNnn....
....nNiNNnnn....
.....nnnnnn.....
.......nn.......`),
  writ: icon(`
..iiIIIIIIIIIi..
.iIIiiiiiiiiNii.
.iIiIIIIIIIIiIi.
..N!IiiiiiiiNN..
..NIIINNNNiIN...
..NIiIIIIIiIN...
..NIINNNNNiIN...
..NIiIIIIIIIN...
..NIINNNiGGGN...
..NiIIIIGRrrG...
..NiIIIIGgdrG...
.iIIiiiiiGggN...
iIIiiiiiir.rN...
iINNNNNNNr.rd...
.NNNNNNNNr..d...`),
  plate: icon(`
...........wWW..
......wwWWWwgGo.
..wWWWWwwggoogo.
.WwggGgggBBBBgo.
.GgBBBbbboogBgo.
.ggBbooggBBbbgo.
.ggBgoBbgBBgbgo.
.ggBgbgBbggbbgo.
.ggBbggBgBBbgGo.
.ggBgbbgBBggGoo.
.ggBBgGGGGoob...
.gGGGooobb......
.oobbb..........`),
  impression: icon(`
....rRRRrrr.....
..rrRRrrrrrdd...
.rRRrrrrrddrrd..
rrRrddrrdRRrrd..
rRrdRRdrRdddrd..
rrrdRRdRrrddrd..
.rRrddrrRrdrrrd.
.rrrdRRrrddrrdd.
.drrdRrrddrrrd..
.drrdRRddddrrrd.
..drrdRRRdrrrd..
...drrrrrrrrd...
.....ddddddd....`),
  lens: icon(`
....oGGGgo......
..ogGIIiiGgo....
.ogIIIiiUNNgo...
.GI!IiiUNnnNG...
oGI!iiUNnnuIgo..
ogiiIUNnnuIIgo..
ogiIUNnnuIIiGo..
ogIUNnnuIIiigo..
.oNNnnuIIiiGg...
.ogNnuIIiiGGo...
..ogGiiIIGooGo..
....oggggo..oo..`),
  key: icon(`
..........ogGgo.
.........ogG!Ggo
.........gG..ogo
.........gg..oGo
.........ogggGgo
........ogGoggo.
.......oGgo.....
......oGgo......
.....oGgo.......
....oGgo........
...oGggo........
..oGgoggo.......
.oGgo.ogo.......
.gggo..o........
..ogo...........`),
  moonKey: icon(`
..........Niii..
.........iI!n...
........iIIi...U
........iIiN...i
........NiIINniI
.........iIIIiiN
........gGgNNN..
.......gGgo.....
......iIi.......
.....iIi........
....iIiN........
...iIiNIi.......
..iIi..iN.......
.iIiN...........
.NiIi...........
..NiN...........`),
  blossom: icon(`
......W.WW......
..tt.WWIIWW..ut.
..uU.WI!IWW.uu..
.WWUUwWWWWwut...
WIWWwwWwwWWWiIIW
WW!IIWgGgWWI!IWW
WWWWWgG!GgWWWWWW
.wwwwWgGgIWWWww.
..t.WIWWWwIIW...
.tuWWIIWWWwIIW..
..tWI!WWwWWWWw..
...wWWWwttwWW...
......uUut......
.....tUut.......
.....ttt........`),
  starling: icon(`
.....o....o.....
.....g....g.....
.U...og..go..I..
.iU...gGGg..iU..
..iIu..go..UI...
..U!IiUogUINn...
..uiiIGGGiNNn...
...tuG!gGgNn....
...ogGGGgggo....
..o..ugGgu..o...
......oggo......
.....I.Uu.G.....
......Uut.......
......ut........
.....u..........`),
  pearl: icon(`
.....gGGGgo.....
...gGgWWWgggo...
..gGgIIIIigogo..
.gGoI!IIIIiNog..
.GgI!!IIIIiiNgo.
oGgIIIIIIiiiNgo.
oggiIIIIiiiNNgo.
oggoiiiiiNNnogo.
.gGgoNNNNnnoGo..
.ogGgooooogGgo..
..oogGgggGGoo...
....oogGgoo.....
......oGo.......`),
  finch: icon(`
..G....I........
..gGU..UII......
...guU.UiiI.....
...guuUuiINN....
....guUuiNn.UGG.
.....uUuinnUI#gG
.....iuUUUiUiig.
....IUuUuiiiNng.
...IUuuuuUNNNg..
..gUUuuutuggg...
.giUuttto.g.....
gUuttu.g.go.....
gtu..ogo.ggo....`),
  flask: icon(`
.....oGGGo.....
.....gWWgo.....
....NIIIIIi....
.....NIiiN.....
.....NiIiN.....
....NIiiiNN....
...NIiIIIiiN...
..NIIzzWzyyiN..
.NI!zzzyyyyyiN.
.NI!zyyyyyyyiN.
.NIyzyyyyyyxiN.
.NiiyyyyyyxxNN.
..NiyyyxxxiiN..
...NiiiiiiNN...
....NNNNNNN....`),
  tome: icon(`
..ogGGGGGGGGgo.
.oGyyyzyyyyyGg.
.goyxxxxxxxyyo.
.goyxxggxxxyyo.
.goyxgG!gxxyyo.
.goyxxGGxxxyyo.
.goyxxggxxxyyo.
.goyxxxgxxxyyo.
.goyxxxxxxxyyo.
.goyGGGGGGGyyo.
.ooGGGGGGGGGgo.
.ogWWWWWWWWWWo.
.ogwwwrRrwwwwo.
..oooorRrooooo.
......r.r......`),
  jewel: icon(`
.....ggggg......
...ggGzzzzgg....
..gG!zzzzzzzg...
.gGzzWzzzzyyyg..
.gzyzWzzzyyyxg..
gGzyyyzzyyyxxxg.
ogyzyyyyyyxxxgo.
.ogyzyyyyxxxgo..
..ogyzyyxxxgo...
...ogyzyxxgo....
....ogyzxgo.....
.....ogGgo......
......ogo.......`),
  lantern: icon(`
......ogg.......
.....og..g......
.....og..g......
....ogGGGgo.....
...ogggggggo....
..gGGGGGGGGGg...
...oigoooogo....
...oGgogGogo....
...oGggWGggo....
...oWgg!Wggo....
...oGgW!WgGo....
...oGgWWWgGo....
..gGGGGGGGGGg...
..ooggGGgggoo...
....ooooooo.....`),
  pack: icon(`
.....bBBBb.....
....Bo...oB....
...oGGGGGggo...
..oGggggggogo..
..oGggooooogo..
.BooggoGgoooB..
oGBooogGgooBgBo
ogBbbboWWobbBgo
ogBoggoGgoooBgo
ogBoobbbbbobBgo
.oBgggooooggBo.
..BoGgbbbbBgo..
...bbbbbbbbb...`),
  armor: icon(`
..NiI......IiN..
.N!iiN....NiiiN.
NIiNnNNNNNNnNiiN
NinNiiIiiIiiNnNN
nnNiiIiNNiIiiNnn
..NiIiiNNiiIiN..
..NiiNnGGnNiiN..
...niNnggnNin...
...niNnNNnNin...
...nNiiNNiiNn...
...nbbgGGgbbn...
..NniiiNNiiiNn..
..niNnnNNnnNin..
..nnn......nnn..`),
  shield: icon(`
......gGGg......
..gGGGGGGGGGGg..
.gGyyyyGyyyyygG.
.gGyzzyGyyyxygG.
.gGyyyG!GyyyygG.
.gGyxGWWWGxxygG.
.gGyyxG!GxyyygG.
..gGyyxGyxxygG..
..ogGyxGyxyGgo..
...ogGyGxyGgo...
....ogGGGGgo....
.....ooggoo.....
.......oo.......`),
  blade: icon(`
............iI!
...........iIIN
..........iIINn
.........iIINn.
........iIINn..
.......iIINn...
......iIINn....
..G..iIINn.....
..gGiIINn......
...gGGNn.......
....ogGg.......
...BBogGg......
..BB...oo......
.gG............
ogo............`),
  bow: icon(`
.......oo.....I
.......ogg...Ii
........oGg.i.n
.........ggN...
.........oNGg..
.........N.go..
.......gN..gg..
......gN...og..
.....gN....og..
....gN....og...
...gN....og....
..gN...ogg.....
.gggggggo......
gg.............
g..............`),
  staff: icon(`
..........oggg..
.........gGzyyg.
........oGzyxyg.
........ogyxxgo.
.........oggggo.
........oGg..go.
.......oGo......
......oGo.......
.....oGo........
....oGo.........
...oGo..........
..oGo...........
.oGo............
ogo.............`),
  hammer: icon(`
.......NiI......
......NI!Ii.....
.....NIiIiiN....
.....iIINiigN...
......iIiggINn..
.......ggIiINnN.
......oGgoNiINiN
.....oGo...nNiN.
....oGo.....nn..
...oGo..........
..oGo...........
.oGo............
ogo.............`),
  cloak: icon(`
.....xyyzzx.....
....xyzzyyyx....
....zyx::xyx....
...xyx::::xyx...
..yzzzxyyxzzzy..
.xyyyyxG!Gxyyyx.
.xzyyxgoogyxzyx.
.xzyyxg..gxyyyx.
xyyyxxg..gxyyzyx
xzyyxg....gxyyyx
xyyyxg....gxyyyx
xyyxg......gxyyx
xzyxg......gxyzx
xgGg........gGgx
..o..........o..`),
  rope: icon(`
...oGGggggo.....
..gGgoooogGg....
.gGoGggggoogo...
.GogGooooggog...
ogog.....ogogo..
ogog.....ogogo..
ogGog...oGgogo..
.gGgogggGgogg...
..oGgggoogggo...
...ooggggooGg...
....ooooo.oGg...
..........ogg...
..........oGo...
..........og....`),
  lute: icon(`
...........ogo.
..........ogGgo
..........nGno.
.........ngn...
........ngn....
.......ngn.....
...gggggn......
..gGGGngo......
.gGG#:ggg......
gGGg:#ggo......
gGGggggoo......
ogGGggoo.......
.oggggo........
..oooo.........`),
  bread: icon(`
..........oGggo.
........ogGWGGgo
......ogGGwoGGgo
....ogGWGgwoGgoo
..ogGGwoGGgggoo.
.gGWWgwoGgggoo..
gGWGwGGgggoo....
gGGgwGggoo......
ogGGggoo........
.ooooo..........`),
  teacup: icon(`
.....i...N......
....i...i.......
.....i...i......
..iiIIIIIIii....
.NWWGPPPWWWiNii.
.nNiiNNNNNnNi..i
..nI!NiinNnNi..i
..nIiNnnNnNnNii.
...nNNiinNn.....
....nnNNnn......
.iIIIIIIIIIIIi..
...nNiiiiNNn....`),
  mug: icon(`
...W....WW......
..WW.WWWWW......
.WWWWIIWWWW.....
.ogGGGGGGgoooo..
.ogGgogGgo...oo.
.ogGgogGgo...oo.
.ogGgogGgo...oo.
.ogGgogooggooo..
.ogGgogGgo......
.ogGgogGgo......
.oGGGGGGGo......
..ooooooo.......`),
  coin: icon(`
....ggGGGGgo....
..gGGggggggGgo..
.gGgooGGGGooGgo.
.GGgoGoggoGoGgo.
oGgoGgoggoogoGgo
oggooGGGgggooGgo
oggoogggGGGooGgo
oggoGgoggoGooGgo
.oggoGGGGGooggo.
.oggggGGgggggo..
..ooogggggooo...
....ooooooo.....`),
}

type IconName = keyof typeof objects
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
const relics: Partial<Record<IconName, number>> = { seal: 0, wakeglass: 1, bell: 2 }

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
  const column = match && relics[match[1]]
  if (column !== undefined) return <PaintedCell column={column} row={1} size={size} />
  return (
    <svg
      className={styles.art}
      width={size}
      height={size}
      viewBox="0 0 18 18"
      shapeRendering="crispEdges"
      aria-hidden
      focusable="false"
    >
      {pigment(objects[match?.[1] ?? "pack"], match?.[2] ?? hash(key) % tints.length)}
    </svg>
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
