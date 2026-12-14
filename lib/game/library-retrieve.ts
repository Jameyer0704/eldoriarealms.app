import { lookupItem } from "@/lib/content/items"
import { lookupNpc, libraryNpcFromCast } from "@/lib/content/npcs"
import { lookupQuest } from "@/lib/content/quests"
import { lookupPower } from "@/lib/content/powers"
import type { LibraryKind, LibraryRow } from "@/lib/content/library"
import { formatLibraryRow } from "@/lib/content/library"
import { npcDefinitionById } from "@/lib/world/npc-cast"

export function libraryRow(kind: LibraryKind, id: string): LibraryRow | undefined {
  if (kind === "item") return lookupItem(id)
  if (kind === "power") return lookupPower(id)
  if (kind === "npc") return lookupNpc(id)
  if (kind === "quest") return lookupQuest(id)
  return undefined
}

export function selectLibraryRows(input: {
  heldItemIds: readonly string[]
  knownPowerIds: readonly string[]
  activeQuestId: string | null
  doneObjectiveIds: readonly string[]
  presentNpcIds: readonly string[]
}): LibraryRow[] {
  const rows: LibraryRow[] = []

  const held = [...input.heldItemIds].reverse().slice(0, 3)
  for (const id of held) {
    const item = lookupItem(id)
    if (item) rows.push(item)
  }

  let npcCount = 0
  for (const id of input.presentNpcIds) {
    if (npcCount >= 2) break
    const fromCatalog = lookupNpc(id)
    if (fromCatalog) {
      rows.push(fromCatalog)
      npcCount++
      continue
    }
    const cast = npcDefinitionById(id)
    if (cast) {
      rows.push(libraryNpcFromCast(cast))
      npcCount++
    }
  }

  if (input.activeQuestId) {
    const quest = lookupQuest(input.activeQuestId)
    if (quest) {
      const done = new Set(input.doneObjectiveIds)
      const nextObjective = quest.objectives.find((o) => !done.has(o.id))
      if (nextObjective) {
        rows.push({
          ...quest,
          mechanical: nextObjective.text.slice(0, 80),
        })
      }
    }
  }

  let powerCount = 0
  for (const id of input.knownPowerIds) {
    if (powerCount >= 2) break
    const power = lookupPower(id)
    if (power) {
      rows.push(power)
      powerCount++
    }
  }

  return rows.slice(0, 8)
}

const LIBRARY_HEADER =
  "### Library\nUse only these rows. Do not invent a second item with a listed id."

export function formatLibraryForPrompt(rows: readonly LibraryRow[]): string {
  if (rows.length === 0) return ""
  const lines = rows.map((row) => formatLibraryRow(row))
  let block = `${LIBRARY_HEADER}\n${lines.join("\n")}`
  while (block.length > 1600 && lines.length > 0) {
    lines.pop()
    block =
      lines.length > 0 ? `${LIBRARY_HEADER}\n${lines.join("\n")}` : ""
  }
  return block
}