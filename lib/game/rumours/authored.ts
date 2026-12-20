import type { RumourDef } from "@/lib/game/rumours/types"

export const AUTHORED_RUMOURS: RumourDef[] = [
  {
    id: "r_erased_names",
    source: "Salt Market stalls",
    text: "Traders say twelve names were scraped off the ferry list.",
    setsFlag: "rumour_erased_names",
  },
  {
    id: "r_guest_book",
    source: "Miri at the Lantern & Lark",
    text: "Someone signed your name in the Lark guest book yesterday.",
    setsFlag: "rumour_guest_book",
  },
  {
    id: "r_forged_seal",
    source: "Orren at the observatory",
    text: "The tide register seal does not match the harbor die.",
    setsFlag: "rumour_forged_seal",
  },
  {
    id: "r_manor_buyer",
    source: "Salt Archive clerk",
    text: "A manor clerk paid for a quiet copy of the register.",
    setsFlag: "rumour_manor_buyer",
  },
  {
    id: "r_grove_path",
    source: "Moon Garden ivy",
    text: "There is a gap in the garden wall that the lamps do not reach.",
    setsFlag: "grove_found",
  },
]

export function rumourDefById(id: string): RumourDef | undefined {
  return AUTHORED_RUMOURS.find((r) => r.id === id)
}