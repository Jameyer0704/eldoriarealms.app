import { romanceCompanionById } from "./companions"
import type { NpcEventKind } from "./types"

type TasteLists = {
  loved: string[]
  liked: string[]
  disliked: string[]
  hated: string[]
}

const TASTES: Record<string, TasteLists> = {
  ysra_venn: {
    loved: ["i_pear_blossom_comb", "i_salt_glass_bead"],
    liked: ["i_honey_cakes", "i_ferry_rope_bracelet"],
    disliked: ["i_court_perfume"],
    hated: ["i_forged_seal_rubbing"],
  },
  orren_vale: {
    loved: ["i_brass_star_chart", "i_dawn_lens"],
    liked: ["i_ink_and_quill", "i_honey_cakes"],
    disliked: ["i_ferry_rope_bracelet"],
    hated: ["i_court_perfume"],
  },
  miri_lark: {
    loved: ["i_lark_song_box", "i_honey_cakes"],
    liked: ["i_pear_blossom_comb", "i_harbor_lantern"],
    disliked: ["i_forged_seal_rubbing"],
    hated: ["i_court_perfume"],
  },
  cael_maren: {
    loved: ["i_court_perfume", "i_brass_star_chart"],
    liked: ["i_dawn_lens", "i_ink_and_quill"],
    disliked: ["i_honey_cakes"],
    hated: ["i_ferry_rope_bracelet"],
  },
}

const LIKE_TAGS = ["honey", "music", "pear", "star", "lantern", "ink", "art"]

export function resolveGiftKind(npcId: string, itemId: string): NpcEventKind {
  const companion = romanceCompanionById(npcId)
  const taste = companion?.giftTaste ?? TASTES[npcId]
  if (!taste) return "gift_liked"
  if (taste.loved.includes(itemId)) return "gift_loved"
  if (taste.liked.includes(itemId)) return "gift_liked"
  if (taste.hated.includes(itemId)) return "gift_hated"
  if (taste.disliked.includes(itemId)) return "gift_disliked"
  const tagHit = LIKE_TAGS.some((t) => itemId.includes(t))
  return tagHit ? "gift_liked" : "gift_liked"
}

export function isGiftOfferText(text: string): boolean {
  const lower = text.toLowerCase()
  return /\b(give|offer)\b/.test(lower)
}