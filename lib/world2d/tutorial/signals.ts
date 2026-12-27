import {
  RIVERVALE_TUTORIAL_INSPECT_IDS,
  RIVERVALE_TUTORIAL_NPC_IDS,
  RIVERVALE_TUTORIAL_PICKUP_HOTSPOT_ID,
  RIVERVALE_TUTORIAL_PICKUP_ITEM_ID,
} from "./quest"
import type { LearnSignal } from "./types"

const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"])

export function isMoveKey(key: string): boolean {
  return MOVE_KEYS.has(key.trim().toLowerCase())
}

export function classifyHotspotInteract(hotspotId: string | null | undefined): LearnSignal | null {
  if (!hotspotId) return null
  const id = hotspotId.trim()
  if (id.startsWith("hs-npc-") || (RIVERVALE_TUTORIAL_NPC_IDS as readonly string[]).includes(id)) {
    const npcId = id.startsWith("hs-npc-") ? id.slice("hs-npc-".length) : id
    return { type: "talk", npcId, hotspotId: id }
  }
  if (id === RIVERVALE_TUTORIAL_PICKUP_HOTSPOT_ID || id === "hs-coin-tray") {
    return {
      type: "pickup",
      hotspotId: id,
      itemId: id === RIVERVALE_TUTORIAL_PICKUP_HOTSPOT_ID ? RIVERVALE_TUTORIAL_PICKUP_ITEM_ID : undefined,
    }
  }
  if ((RIVERVALE_TUTORIAL_INSPECT_IDS as readonly string[]).includes(id) || id.startsWith("hs-")) {
    if (id.startsWith("hs-exit-") || id.startsWith("warp-")) return null
    return { type: "inspect", hotspotId: id }
  }
  return { type: "inspect", hotspotId: id }
}

export function classifyUiLabel(label: string): LearnSignal | null {
  const text = label.trim().toLowerCase()
  if (!text) return null
  if (text.includes("quest") || text.includes("journal")) return { type: "journal" }
  if (text === "interact (e)" || text.startsWith("interact")) return null
  if (text.includes("talk")) return { type: "talk" }
  if (text.includes("inspect") || text.includes("look")) return { type: "inspect" }
  if (text.includes("pick up") || text.includes("take")) return { type: "pickup" }
  return null
}

export function textMentionsSavingThrow(text: string): boolean {
  return /\bsaving throws?\b|\bsave against\b/i.test(text)
}

export function textMentionsAdvantage(text: string): boolean {
  return /\badvantage\b|\bdisadvantage\b/i.test(text)
}
