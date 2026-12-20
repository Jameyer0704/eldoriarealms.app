import type {
  CanonFactScope,
  ParsedBossTag,
  ParsedCallbackTag,
  ParsedFactTag,
  ParsedFlagTag,
  ParsedItemStoryTag,
  ParsedQuestTag,
  ParsedVowTag,
  ParsedWoundTag,
  ParseCanonTagsResult,
  WoundSeverity,
} from "@/lib/game/canon/types"

const SCOPES = new Set<CanonFactScope>(["world", "npc", "heroine", "quest", "romance"])

export const CANON_TAG_STRIP_PATTERNS: RegExp[] = [
  /\[\s*FACT\s*:[^\]]+\]/gi,
  /\[\s*WOUND\s*:[^\]]+\]/gi,
  /\[\s*VOW\s*:[^\]]+\]/gi,
  /\[\s*FLAG\s*:[^\]]+\]/gi,
  /\[\s*BOSS\s*:[^\]]+\]/gi,
  /\[\s*ITEM_USED\s*:\s*[^\]]+\]/gi,
  /\[\s*QUEST\s*:[^\]]+\]/gi,
  /\[\s*CALLBACK\s*:[^\]]+\]/gi,
]

export function stripCanonTags(text: string): string {
  let out = text
  for (const re of CANON_TAG_STRIP_PATTERNS) {
    re.lastIndex = 0
    out = out.replace(re, "")
  }
  return out
}

function parseFact(raw: string): ParsedFactTag | null {
  const m = raw.match(/\[\s*FACT\s*:\s*([^|]+)\|\s*([^|]+)\|\s*([123])\s*\|\s*([^\]]+)\]/i)
  if (!m) return null
  const scope = m[1].trim().toLowerCase() as CanonFactScope
  if (!SCOPES.has(scope)) return null
  const subjectRaw = m[2].trim()
  const weight = Number(m[3]) as 1 | 2 | 3
  const text = m[4].trim().slice(0, 120)
  if (!text) return null
  return {
    scope,
    subjectId: subjectRaw === "none" || subjectRaw === "_" ? undefined : subjectRaw.slice(0, 60),
    weight,
    text,
    raw,
  }
}

function parseWound(raw: string): ParsedWoundTag | null {
  const m = raw.match(
    /\[\s*WOUND\s*:\s*(add|heal)\s*\|\s*([^|]+)\|\s*([^|]*)\|\s*([^\]]+)\]/i,
  )
  if (!m) return null
  const action = m[1].toLowerCase() as "add" | "heal"
  const id = m[2].trim().slice(0, 40)
  const sevRaw = m[3].trim().toLowerCase()
  const severity = (["scratch", "bleeding", "scarred", "cursed"] as const).includes(
    sevRaw as WoundSeverity,
  )
    ? (sevRaw as WoundSeverity)
    : undefined
  const label = m[4].trim().slice(0, 120)
  return { action, id, severity, label, raw }
}

function parseVow(raw: string): ParsedVowTag | null {
  const m = raw.match(/\[\s*VOW\s*:\s*(open|kept|broken)\s*\|\s*([^|]+)\|\s*([^\]]+)\]/i)
  if (!m) return null
  return {
    status: m[1].toLowerCase() as ParsedVowTag["status"],
    npcId: m[2].trim().slice(0, 40),
    text: m[3].trim().slice(0, 100),
    raw,
  }
}

function parseFlag(raw: string): ParsedFlagTag | null {
  const m = raw.match(/\[\s*FLAG\s*:\s*([^|]+)\|\s*([^\]]+)\]/i)
  if (!m) return null
  const key = m[1].trim().slice(0, 60)
  const valRaw = m[2].trim()
  let value: boolean | string | number = valRaw
  if (valRaw.toLowerCase() === "true") value = true
  else if (valRaw.toLowerCase() === "false") value = false
  else if (/^-?\d+$/.test(valRaw)) value = Number(valRaw)
  return { key, value, raw }
}

function parseBoss(raw: string): ParsedBossTag | null {
  const m = raw.match(/\[\s*BOSS\s*:\s*([^|]+)\|\s*([^\]]+)\]/i)
  if (!m) return null
  const bossId = m[1].trim().slice(0, 40)
  const tail = m[2].trim()
  const dmg = tail.match(/^damage\s+(\d+)/i)
  if (dmg) {
    return { bossId, action: "damage", amount: Number(dmg[1]), raw }
  }
  const action = tail.toLowerCase()
  if (action === "phase_trigger" || action === "spare" || action === "escape") {
    return { bossId, action, raw }
  }
  return null
}

function parseItemUsed(raw: string): ParsedItemStoryTag | null {
  const m = raw.match(/\[\s*ITEM_USED\s*:\s*([^\]]+)\]/i)
  if (!m) return null
  return { storyItemId: m[1].trim().slice(0, 60), raw }
}

function parseQuest(raw: string): ParsedQuestTag | null {
  const m = raw.match(/\[\s*QUEST\s*:\s*([^|]+)\|\s*([^\]]+)\]/i)
  if (!m) return null
  return { questId: m[1].trim(), stepId: m[2].trim(), raw }
}

function parseCallback(raw: string): ParsedCallbackTag | null {
  const m = raw.match(/\[\s*CALLBACK\s*:\s*([^|]+)\|\s*([^\]]+)\]/i)
  if (!m) return null
  return { decisionId: m[1].trim().slice(0, 80), consequence: m[2].trim().slice(0, 120), raw }
}

export function parseCanonTags(text: string): ParseCanonTagsResult {
  const result: ParseCanonTagsResult = {
    facts: [],
    wounds: [],
    vows: [],
    flags: [],
    boss: [],
    itemUsed: [],
    itemGainedStory: [],
    quests: [],
    callbacks: [],
    rejected: [],
  }
  const tagRe =
    /\[\s*(FACT|WOUND|VOW|FLAG|BOSS|ITEM_USED|QUEST|CALLBACK)\s*:[^\]]+\]/gi
  let match: RegExpExecArray | null
  const seenFacts = 0
  while ((match = tagRe.exec(text)) !== null) {
    const raw = match[0]
    const kind = match[1].toUpperCase()
    if (kind === "FACT") {
      if (result.facts.length >= 2) {
        result.rejected.push({ raw, reason: "fact_cap" })
        continue
      }
      const parsed = parseFact(raw)
      if (parsed) result.facts.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "WOUND") {
      const parsed = parseWound(raw)
      if (parsed) result.wounds.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "VOW") {
      const parsed = parseVow(raw)
      if (parsed) result.vows.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "FLAG") {
      const parsed = parseFlag(raw)
      if (parsed) result.flags.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "BOSS") {
      const parsed = parseBoss(raw)
      if (parsed) result.boss.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "ITEM_USED") {
      const parsed = parseItemUsed(raw)
      if (parsed) result.itemUsed.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "QUEST") {
      const parsed = parseQuest(raw)
      if (parsed) result.quests.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
      continue
    }
    if (kind === "CALLBACK") {
      const parsed = parseCallback(raw)
      if (parsed) result.callbacks.push(parsed)
      else result.rejected.push({ raw, reason: "parse_error" })
    }
  }
  void seenFacts
  return result
}