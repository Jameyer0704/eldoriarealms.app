import type {
  ParsedBondVow,
  ParsedCraft,
  ParsedFaction,
  ParsedHome,
  ParsedJob,
  ParsedOpenWorldTag,
  ParsedPlocNew,
  ParsedRelModel,
} from "./types"

const SPLIT = /\s*\|\s*/

function parsePlocNew(raw: string): ParsedPlocNew | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 5) return null
  const [name, regionId, kind, atmosphereDay, atmosphereNight] = parts
  if (!name || !regionId) return null
  return { tag: "PLOC_NEW", name, regionId, kind, atmosphereDay, atmosphereNight }
}

function parseHome(raw: string): ParsedHome | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 4) return null
  const action = parts[0]?.toLowerCase()
  if (action !== "buy" && action !== "decor" && action !== "invite") return null
  const costGp = Number.parseInt(parts[3] ?? "", 10)
  return {
    tag: "HOME",
    action,
    homeId: parts[1] ?? "",
    detail: parts[2] ?? "",
    costGp: Number.isFinite(costGp) ? costGp : 0,
  }
}

function parseFaction(raw: string): ParsedFaction | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 2) return null
  const action = parts[0]?.toLowerCase()
  if (action !== "join" && action !== "rank_up" && action !== "leave") return null
  return { tag: "FACTION", action, factionId: parts[1] ?? "" }
}

function parseRelModel(raw: string): ParsedRelModel | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 1) return null
  const model = parts[0]?.toLowerCase()
  if (model !== "exclusive" && model !== "polyamorous") return null
  const npc = parts[1]?.toLowerCase()
  const npcId =
    npc && npc !== "none" && npc !== "null" ? parts[1]!.trim() : undefined
  return { tag: "REL_MODEL", model, npcId }
}

function parseBondVow(raw: string): ParsedBondVow | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 2) return null
  return { tag: "BOND_VOW", npcId: parts[0]!, ceremonyStyle: parts[1]! }
}

function parseJob(raw: string): ParsedJob | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 3) return null
  const action = parts[0]?.toLowerCase()
  if (action !== "take" && action !== "work" && action !== "quit") return null
  const payGp = Number.parseInt(parts[2] ?? "", 10)
  return {
    tag: "JOB",
    action,
    jobId: parts[1] ?? "",
    payGp: Number.isFinite(payGp) ? payGp : 0,
  }
}

function normalizeRarity(raw: string): string {
  return raw.trim().toLowerCase().replaceAll(" ", "_")
}

function parseCraft(raw: string): ParsedCraft | null {
  const parts = raw.split(SPLIT).map((p) => p.trim())
  if (parts.length < 5) return null
  const bonusNum = Number.parseInt(parts[4] ?? "", 10)
  const scopeRaw = parts[3]?.toLowerCase()
  const bonusScope =
    scopeRaw && scopeRaw !== "none" && scopeRaw !== "null" ? parts[3]! : null
  return {
    tag: "CRAFT",
    name: parts[0] ?? "",
    kind: parts[1] ?? "",
    rarity: normalizeRarity(parts[2] ?? ""),
    bonusScope,
    bonusNum: Number.isFinite(bonusNum) ? bonusNum : 0,
  }
}

const TAG_RES: Array<{ name: string; parse: (body: string) => ParsedOpenWorldTag | null }> = [
  { name: "PLOC_NEW", parse: parsePlocNew },
  { name: "HOME", parse: parseHome },
  { name: "FACTION", parse: parseFaction },
  { name: "REL_MODEL", parse: parseRelModel },
  { name: "BOND_VOW", parse: parseBondVow },
  { name: "JOB", parse: parseJob },
  { name: "CRAFT", parse: parseCraft },
]

const OPEN_TAG_RE = /\[\s*(PLOC_NEW|HOME|FACTION|REL_MODEL|BOND_VOW|JOB|CRAFT)\s*:\s*([^\]]+)\]/gi

export function parseOpenWorldTags(text: string): ParsedOpenWorldTag[] {
  const out: ParsedOpenWorldTag[] = []
  const hay = text.slice(0, 20_000)
  let match: RegExpExecArray | null
  OPEN_TAG_RE.lastIndex = 0
  while ((match = OPEN_TAG_RE.exec(hay)) !== null) {
    const key = match[1]!.toUpperCase()
    const body = match[2]!
    const row = TAG_RES.find((t) => t.name === key)
    const parsed = row?.parse(body)
    if (parsed) out.push(parsed)
  }
  return out
}

const STRIP_RE = /\[\s*(?:PLOC_NEW|HOME|FACTION|REL_MODEL|BOND_VOW|JOB|CRAFT)\s*:[^\]]+\]/gi

export function stripOpenWorldTags(text: string): string {
  return text.replace(STRIP_RE, "").replace(/\n{3,}/g, "\n\n").trim()
}