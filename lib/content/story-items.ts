import type { NpcEventKind } from "@/lib/game/bonds/types"
import type { RoomEffect } from "@/lib/game/locations"

export type ItemKind = "gift" | "keepsake" | "gear" | "consumable" | "relic"

export interface StoryItem {
  id: string
  name: string
  kind: ItemKind
  libraryId?: string
  story: string
  look: string
  giftable: boolean
  use?: {
    label: string
    effect: RoomEffect | { type: "heal" | "buff"; amount: number; check?: string }
    consumes: boolean
  }
  reactions?: Record<string, { text: string; kind: NpcEventKind | string }>
  questIds?: string[]
  keepsakeFrom?: string
}

export const KIND_LABELS: Record<ItemKind, string> = {
  gift: "Gift",
  keepsake: "Keepsake",
  gear: "Gear",
  consumable: "Consumable",
  relic: "Relic",
}

export const STORY_ITEMS: readonly StoryItem[] = [
  {
    id: "i_pear_blossom_comb",
    name: "Pear-blossom comb",
    kind: "gift",
    story: "Carved pear wood, warm from a pocket. Harbor dates end with this comb offered or kept.",
    look: "Petals are etched into the teeth; it smells faintly of spring rain.",
    giftable: true,
    reactions: {
      ysra_venn: {
        kind: "gift_loved",
        text: "She turns it over twice before she smiles.",
      },
    },
  },
  {
    id: "i_salt_glass_bead",
    name: "Salt glass bead",
    kind: "keepsake",
    story: "Ysra's bead from the tide under the pier — still warm from the water.",
    look: "A thumb-sized globe, cloudy blue, with a hairline crack like a wave frozen mid-break.",
    giftable: false,
    keepsakeFrom: "ysra_venn",
    reactions: {
      ysra_venn: { kind: "gift_liked", text: "You kept it." },
    },
  },
  {
    id: "i_ferry_rope_bracelet",
    name: "Ferry-rope bracelet",
    kind: "gift",
    story: "Dockhands knot these for luck before the spring crossings.",
    look: "Twisted hemp dyed harbor blue, salt-stiff but carefully woven.",
    giftable: true,
    reactions: {
      ysra_venn: { kind: "gift_liked", text: "She hooks it on a cleat pin without looking." },
      orren_vale: { kind: "gift_disliked", text: "He thanks you, then sets it down like evidence." },
      cael_maren: { kind: "gift_hated", text: "His smile stays, but the bracelet vanishes from his hand." },
    },
  },
  {
    id: "i_brass_star_chart",
    name: "Brass star chart",
    kind: "gift",
    story: "A pocket chart of the harbor sky, traded only after dusk at the night stalls.",
    look: "Etched brass plates click together; constellations match the observatory dome.",
    giftable: true,
    reactions: {
      orren_vale: { kind: "gift_loved", text: "His breath catches. \"You found the winter arc.\"" },
      cael_maren: { kind: "gift_loved", text: "He traces a constellation like a name he misses." },
    },
  },
  {
    id: "i_dawn_lens",
    name: "Dawn lens",
    kind: "gear",
    story: "A small lens for reading the harbor at first light.",
    look: "Glass no wider than a coin, rimmed in cold brass that never fogs.",
    giftable: true,
    use: {
      label: "Use",
      effect: { type: "buff", amount: 2, check: "Perception at dawn" },
      consumes: false,
    },
    reactions: {
      orren_vale: { kind: "gift_loved", text: "He polishes it once, gently, like restoring a memory." },
    },
  },
  {
    id: "i_ink_and_quill",
    name: "Ink and silver quill",
    kind: "gift",
    story: "For letters never sent — court ink that refuses to fade.",
    look: "Silver nib, a vial of midnight ink, and wax that smells of cold rain.",
    giftable: true,
    reactions: {
      orren_vale: { kind: "gift_liked", text: "He weighs the quill like a star he might name after you." },
      cael_maren: { kind: "gift_liked", text: "He laughs once. \"You arm a dangerous habit.\"" },
    },
  },
  {
    id: "i_honey_cakes",
    name: "Honey cakes",
    kind: "consumable",
    story: "Miri's recipe: soft, sweet, and honest about needing a break.",
    look: "Glazed rounds wrapped in wax paper, still warm from the Lark's oven.",
    giftable: true,
    use: { label: "Use", effect: { type: "heal", amount: 2 }, consumes: true },
    reactions: {
      miri_lark: { kind: "gift_loved", text: "She breaks one in half and gives you the larger piece." },
      ysra_venn: { kind: "gift_liked", text: "She eats on the ferry rail, crumbs blown to sea." },
      orren_vale: { kind: "gift_liked", text: "He takes one precisely and saves the rest for later." },
      cael_maren: { kind: "gift_disliked", text: "He prefers wine; the cakes vanish to a servant." },
    },
  },
  {
    id: "i_lark_song_box",
    name: "Lark song box",
    kind: "gift",
    story: "Plays three notes of a dock song Miri hums when the bar empties.",
    look: "Palm-sized lacquer, a brass lark that turns to release the tune.",
    giftable: true,
    reactions: {
      miri_lark: { kind: "gift_loved", text: "She stills mid-step when the third note ends." },
    },
  },
  {
    id: "i_harbor_lantern",
    name: "Harbor lantern",
    kind: "gear",
    story: "Lights dark rooms; dockhands swear it finds what the tide hides.",
    look: "Blue glass panels, rope handle, wick that smells of pear wood smoke.",
    giftable: true,
    use: { label: "Use", effect: { type: "narrate" }, consumes: false },
    reactions: {
      miri_lark: { kind: "gift_liked", text: "She hangs it without asking whose shift ends next." },
    },
  },
  {
    id: "i_court_perfume",
    name: "Court perfume",
    kind: "gift",
    story: "Expensive, cold scent from the capital — never meant for ferry decks.",
    look: "A slim crystal vial, seal unbroken, smell like frost on marble.",
    giftable: true,
    reactions: {
      cael_maren: { kind: "gift_loved", text: "He inhales once and looks suddenly younger." },
      ysra_venn: { kind: "gift_hated", text: "She steps back. \"That smell belongs to the people who erase us.\"" },
      orren_vale: { kind: "gift_hated", text: "He caps it fast. \"Please don't bring court air into the dome.\"" },
      miri_lark: { kind: "gift_hated", text: "Her eyes harden. \"Guests who wear that lie about why they're here.\"" },
    },
  },
  {
    id: "i_forged_seal_rubbing",
    name: "Rubbing of the forged seal",
    kind: "relic",
    story: "Proof the tide register was altered — wax and guilt captured on paper.",
    look: "Charcoal tracing, a notch in the seal every honest stamp should lack.",
    giftable: true,
    questIds: ["main_names_fade"],
    reactions: {
      orren_vale: { kind: "gift_liked", text: "He aligns it with his charts without a word." },
      ysra_venn: { kind: "gift_hated", text: "She won't touch it. \"Don't ask me to wear their forgery like jewelry.\"" },
    },
  },
  {
    id: "i_guest_book_page",
    name: "Page from the guest book",
    kind: "relic",
    story: "Shows your signature from yesterday — ink still drying when Miri found it.",
    look: "Torn ledger paper, your name in a hand you almost recognize.",
    giftable: false,
    questIds: ["romance_miri_guest_book"],
    reactions: {
      miri_lark: { kind: "gift_liked", text: "Her fingers hover over the ink. \"So you did come back.\"" },
    },
  },
] as const

const byId = new Map(STORY_ITEMS.map((item) => [item.id, item]))

export function storyItemById(id: string): StoryItem | undefined {
  return byId.get(id)
}

export function allStoryItemIds(): string[] {
  return STORY_ITEMS.map((i) => i.id)
}