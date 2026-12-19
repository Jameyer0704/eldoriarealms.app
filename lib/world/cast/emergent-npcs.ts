import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import type { NpcMemoryEntry, RomanceStage } from "@/lib/game/bonds/types"
import {
  canonNpcIdForName,
  isCanonCastName,
} from "@/lib/world/cast/canonical-names"
import { normalizeCastLeadName } from "@/lib/world/cast/leads"

export const EMERGENT_NPC_CAP = 24
export const MAX_NPC_NEW_TAGS_PER_TURN = 2
export const EMERGENT_MEMORY_CAP = 6
export const EMERGENT_PROMPT_CHAR_BUDGET = 360

const GENERIC_NAMES = new Set(
  ["guard", "merchant", "stranger", "soldier", "villager", "innkeeper"].map((s) =>
    s.toLowerCase(),
  ),
)

const SCHOOL_FRAMING =
  /\b(?:academy student|high school|schoolgirl|schoolboy|teen student|young student)\b/i

const KINSHIP_BLOCK =
  /\b(?:younger|little|elder)\s+(?:sister|brother|cousin|daughter|son)\b|\b(?:my|your)\s+(?:sister|brother|mother|father|parent|cousin)\b/i

export interface EmergentNpcBond {
  stage: RomanceStage
  affection: number
  trust: number
  tension: number
  giftsReceived: string[]
  memory: NpcMemoryEntry[]
  milestoneScenesSeen: string[]
  romanceDeclined?: boolean
}

export interface EmergentNpc {
  id: string
  name: string
  age: number
  gender: "woman" | "man" | "nonbinary"
  pronouns: string
  species: string
  role: string
  look: string
  personality: string
  want: string
  homeLocationId: string
  lastSeenLocationId: string
  createdTurn: number
  lastSeenTurn: number
  romanceable: boolean
  bond: EmergentNpcBond
  portrait?: { url: string; tier: "pg13" | "steamy"; generatedTurn: number }
}

export type EmergentNpcDraft = Omit<
  EmergentNpc,
  "id" | "createdTurn" | "lastSeenTurn" | "romanceable" | "bond" | "portrait"
> & {
  id?: string
  createdTurn?: number
  lastSeenTurn?: number
  romanceable?: boolean
  bond?: Partial<EmergentNpcBond>
}

export type EmergentValidationResult =
  | { ok: true }
  | { ok: false; reason: string; log?: string }

export function emptyEmergentBond(): EmergentNpcBond {
  return {
    stage: "stranger",
    affection: 0,
    trust: 0,
    tension: 0,
    giftsReceived: [],
    memory: [],
    milestoneScenesSeen: [],
  }
}

export function validateEmergentNpc(
  draft: Pick<
    EmergentNpcDraft,
    "name" | "age" | "gender" | "pronouns" | "species" | "role" | "look" | "personality" | "want"
  >,
): EmergentValidationResult {
  const name = draft.name?.trim() ?? ""
  if (!name || name.length > 48) {
    return { ok: false, reason: "invalid_name" }
  }
  if (GENERIC_NAMES.has(name.toLowerCase())) {
    return { ok: false, reason: "generic_name" }
  }
  if (typeof draft.age !== "number" || Number.isNaN(draft.age) || draft.age < 21) {
    return { ok: false, reason: "age_floor", log: "emergent_npc_blocked:age" }
  }

  const blob = [name, draft.role, draft.look, draft.personality, draft.want].join(" ")
  if (SCHOOL_FRAMING.test(blob)) {
    return { ok: false, reason: "youthful_framing", log: "emergent_npc_blocked:youthful" }
  }
  const fictionHit = fictionLimitViolation(blob)
  if (fictionHit === "minor-sexual") {
    return { ok: false, reason: "youthful_framing", log: "emergent_npc_blocked:youthful" }
  }
  if (fictionHit === "real-person") {
    return { ok: false, reason: "real_person", log: "emergent_npc_blocked:real_person" }
  }
  if (KINSHIP_BLOCK.test(blob)) {
    return { ok: false, reason: "kinship", log: "emergent_npc_blocked:kinship" }
  }
  if (isCanonCastName(name)) {
    return { ok: false, reason: "canon_collision" }
  }
  return { ok: true }
}

export type ParsedNpcNewTag = {
  name: string
  age: number
  gender: "woman" | "man" | "nonbinary"
  pronouns: string
  species: string
  role: string
  look: string
  personality: string
  want: string
}

const NPC_NEW_RE =
  /^\[NPC_NEW:\s*([^|\]]+)\|\s*(\d+)\s*\|\s*(woman|man|nonbinary)\s*\|\s*([^|\]]+)\|\s*([^|\]]+)\|\s*([^|\]]+)\|\s*([^|\]]+)\|\s*([^|\]]+)\|\s*([^\]]+)\]\s*$/i

export function parseNpcNewTag(line: string): ParsedNpcNewTag | null {
  const trimmed = line.trim()
  const match = NPC_NEW_RE.exec(trimmed)
  if (!match) return null
  const age = Number.parseInt(match[2], 10)
  if (Number.isNaN(age)) return null
  return {
    name: match[1].trim(),
    age,
    gender: match[3].toLowerCase() as ParsedNpcNewTag["gender"],
    pronouns: match[4].trim(),
    species: match[5].trim(),
    role: match[6].trim().slice(0, 60),
    look: match[7].trim().slice(0, 140),
    personality: match[8].trim().slice(0, 120),
    want: match[9].trim().slice(0, 120),
  }
}

export function extractNpcNewTags(text: string): ParsedNpcNewTag[] {
  const out: ParsedNpcNewTag[] = []
  for (const line of text.split("\n")) {
    const parsed = parseNpcNewTag(line)
    if (parsed) out.push(parsed)
    if (out.length >= MAX_NPC_NEW_TAGS_PER_TURN) break
  }
  return out
}

export function emergentNpcId(name: string, turn: number): string {
  const slug = normalizeCastLeadName(name).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
  const hash = shortHash4(`${slug}:${turn}`)
  return `em_${slug || "npc"}_${hash}`
}

function shortHash4(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0
  }
  return (h % 0x10000).toString(16).padStart(4, "0")
}

export function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i += 1) dp[i][0] = i
  for (let j = 0; j <= n; j += 1) dp[0][j] = j
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

export function findEmergentDuplicate(
  list: EmergentNpc[],
  name: string,
  homeLocationId: string,
): EmergentNpc | undefined {
  const key = normalizeCastLeadName(name)
  return list.find((npc) => {
    const nk = normalizeCastLeadName(npc.name)
    if (nk === key) return true
    return levenshtein(nk, key) <= 2 && npc.homeLocationId === homeLocationId
  })
}

export type ApplyNpcNewResult =
  | { action: "reject"; reason: string; canonNpcId?: string }
  | { action: "merge"; npc: EmergentNpc }
  | { action: "create"; npc: EmergentNpc }

export function applyNpcNewTag(
  parsed: ParsedNpcNewTag,
  ctx: {
    turn: number
    locationId: string
    existing: EmergentNpc[]
  },
): ApplyNpcNewResult {
  const canonId = canonNpcIdForName(parsed.name)
  if (canonId || isCanonCastName(parsed.name)) {
    return { action: "reject", reason: "canon_collision", canonNpcId: canonId ?? undefined }
  }
  const validation = validateEmergentNpc(parsed)
  if (!validation.ok) {
    return { action: "reject", reason: validation.reason }
  }
  const dup = findEmergentDuplicate(ctx.existing, parsed.name, ctx.locationId)
  if (dup) {
    return {
      action: "merge",
      npc: {
        ...dup,
        lastSeenTurn: ctx.turn,
        lastSeenLocationId: ctx.locationId,
      },
    }
  }
  const id = emergentNpcId(parsed.name, ctx.turn)
  return {
    action: "create",
    npc: {
      id,
      name: parsed.name.slice(0, 48),
      age: parsed.age,
      gender: parsed.gender,
      pronouns: parsed.pronouns,
      species: parsed.species,
      role: parsed.role,
      look: parsed.look,
      personality: parsed.personality,
      want: parsed.want,
      homeLocationId: ctx.locationId,
      lastSeenLocationId: ctx.locationId,
      createdTurn: ctx.turn,
      lastSeenTurn: ctx.turn,
      romanceable: false,
      bond: emptyEmergentBond(),
    },
  }
}

export function evictEmergentNpcIfNeeded(list: EmergentNpc[]): EmergentNpc[] {
  if (list.length < EMERGENT_NPC_CAP) return list
  const evictable = list
    .filter(
      (n) =>
        !n.romanceable &&
        n.bond.stage === "stranger" &&
        n.bond.affection === 0 &&
        (n.bond.memory?.length ?? 0) === 0,
    )
    .sort((a, b) => a.lastSeenTurn - b.lastSeenTurn)
  if (evictable.length === 0) return list
  const victim = evictable[0]
  return list.filter((n) => n.id !== victim.id)
}

export function trimEmergentMemory(npc: EmergentNpc): EmergentNpc {
  const memory = [...(npc.bond.memory ?? [])]
  if (memory.length <= EMERGENT_MEMORY_CAP) return npc
  memory.sort((a, b) => (a.weight !== b.weight ? a.weight - b.weight : a.turn - b.turn))
  const trimmed = memory.slice(memory.length - EMERGENT_MEMORY_CAP)
  return { ...npc, bond: { ...npc.bond, memory: trimmed } }
}

export type RomancePromotionInput = {
  playerConfirmedRomance?: boolean
  playerDeclinedRomance?: boolean
  playerFlirted?: boolean
}

export function canPromoteEmergentRomance(npc: EmergentNpc): boolean {
  if (npc.age < 21) return false
  if (npc.bond.romanceDeclined) return false
  if (npc.romanceable) return false
  const kinCheck = validateEmergentNpc(npc)
  if (!kinCheck.ok && kinCheck.reason === "kinship") return false
  return npc.bond.affection >= 3 && npc.bond.trust >= 2 && npc.bond.stage === "friend"
}

export function applyEmergentRomancePromotion(
  npc: EmergentNpc,
  input: RomancePromotionInput,
): EmergentNpc {
  if (input.playerDeclinedRomance) {
    return {
      ...npc,
      bond: { ...npc.bond, romanceDeclined: true },
    }
  }
  if (!input.playerConfirmedRomance || !canPromoteEmergentRomance(npc)) {
    return npc
  }
  return { ...npc, romanceable: true }
}

export type EmergentGiftTaste = {
  likedTag: string | null
  dislikedTag: string | null
}

const ROLE_LIKE: Record<string, string> = {
  smith: "ember",
  scholar: "ink",
  captain: "lantern",
  shipwright: "rope",
  healer: "honey",
  spy: "veiled",
  guard: "iron",
  merchant: "cakes",
}

const PERSONALITY_DISLIKE: Record<string, string> = {
  proud: "perfume",
  humble: "court",
  fierce: "perfume",
  gentle: "war",
  witty: "rope",
}

export function deriveEmergentGiftTastes(
  role: string,
  personality: string,
): EmergentGiftTaste {
  const roleKey = Object.keys(ROLE_LIKE).find((k) => role.toLowerCase().includes(k))
  const traitKey = Object.keys(PERSONALITY_DISLIKE).find((k) =>
    personality.toLowerCase().includes(k),
  )
  return {
    likedTag: roleKey ? ROLE_LIKE[roleKey] : null,
    dislikedTag: traitKey ? PERSONALITY_DISLIKE[traitKey] : null,
  }
}

export function resolveEmergentGiftKind(
  npc: EmergentNpc,
  itemId: string,
): "gift_loved" | "gift_liked" | "gift_disliked" | "gift_hated" {
  const { likedTag, dislikedTag } = deriveEmergentGiftTastes(npc.role, npc.personality)
  if (dislikedTag && itemId.includes(dislikedTag)) return "gift_disliked"
  if (likedTag && itemId.includes(likedTag)) return "gift_liked"
  return "gift_liked"
}

/** ~90 token budget for Block 4 (`emergent-romance.md` §5). */
export function formatEmergentNpcPromptLine(npc: EmergentNpc): string {
  const mem = [...(npc.bond.memory ?? [])]
    .sort((a, b) => b.weight - a.weight || b.turn - a.turn)
    .slice(0, 2)
    .map((m) => m.text)
  const base = `${npc.name} (${npc.age}, ${npc.species}, ${npc.role}): ${npc.personality}. Wants: ${npc.want}. Stage: ${npc.bond.stage}.`
  const memLine = mem.length > 0 ? ` Memories: ${mem.join("; ")}.` : ""
  const line = base + memLine
  return line.length > EMERGENT_PROMPT_CHAR_BUDGET
    ? `${line.slice(0, EMERGENT_PROMPT_CHAR_BUDGET - 1)}…`
    : line
}

export function emergentPromptBudgetForPresent(npcs: EmergentNpc[]): number {
  return npcs.reduce((sum, n) => sum + formatEmergentNpcPromptLine(n).length, 0)
}