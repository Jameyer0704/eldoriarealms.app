import { npcDefinitionById } from "@/lib/world/npc-cast"
import { affinityWord, stageLabel, tensionWord, trustWord } from "./meter-words"
import { bondDefaultsFromRaw } from "./defaults"
import { pickMemoryForPrompt } from "./memory-entries"

export interface BondPromptNpc {
  id: string
  name: string
  affection: number
  trust?: number
  tension?: number
  romanceable?: boolean
  stage?: import("./types").RomanceStage
  romanceDeclined?: boolean
  memory?: import("./types").NpcMemoryEntry[]
}

export interface BondPromptMemory {
  npcs: BondPromptNpc[]
  companions: BondPromptNpc[]
  scene: { present: string[] }
}

type BondSubject = BondPromptNpc

function subjectBondFields(subject: BondSubject) {
  return bondDefaultsFromRaw(subject)
}

function arcCue(npcId: string): string {
  const def = npcDefinitionById(npcId)
  if (!def?.want) return ""
  return `Arc: ${def.want.slice(0, 72)}`
}

export function bondContextBlockForNpc(subject: BondSubject): string {
  const bond = subjectBondFields(subject)
  const aff = subject.affection
  const trust = subject.trust ?? 0
  const tension = subject.tension ?? 0
  const name = subject.name
  const stage = stageLabel(bond.stage, bond.romanceDeclined)
  const memories = pickMemoryForPrompt(bond.memory, 3)
    .map((m) => `• ${m.text}`)
    .join(" ")
  const cue = arcCue(subject.id)
  const weight3 = bond.memory.some((m) => m.weight === 3)
  const callback =
    weight3 ? "Callback: reference their weight-3 memory within 3 turns." : ""
  return `${name}: ${stage}; Affinity ${affinityWord(aff)}; Trust ${trustWord(trust)}; Tension ${tensionWord(tension)}. ${memories} ${cue} ${callback}`.replace(
    /\s+/g,
    " ",
  ).trim()
}

function presentNpcIdsFromMemory(memory: BondPromptMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) ids.push(byName.id)
    const comp = memory.companions.find((c) => c.id === token || c.name === token)
    if (comp) ids.push(comp.id)
  }
  return ids
}

export function buildBondPromptContext(
  memory: BondPromptMemory,
  presentNpcIds?: string[],
  budget = 600,
): string {
  const ids = new Set((presentNpcIds ?? presentNpcIdsFromMemory(memory)).map((id) => id.toLowerCase()))
  const subjects: BondSubject[] = [
    ...memory.npcs.filter((n) => ids.has(n.id)),
    ...memory.companions.filter((c) => ids.has(c.id)),
  ]
  if (subjects.length === 0) return ""

  const lines = subjects.map((s) => bondContextBlockForNpc(s))
  let block = `## BONDS\n${lines.join("\n")}`
  if (block.length > budget) {
    block = block.slice(0, budget - 1) + "…"
  }
  return block
}

export const BOND_TAG_INSTRUCTION = `Hidden bond tags (engine only, never visible to the player): when a bond event occurs, append up to 2 lines per present NPC as [BOND: npc_id | kind]. Valid kinds include kindness, flirt, shared_moment, gift_loved, gift_liked, defended, confided, apology, ignored, insulted, boundary_crossed, betrayed, rival_attention. Ignore unknown kinds.`