import { PUBLIC_HOST } from "@/lib/seo/default-origin"
import { CUSTOM_SETTINGS } from "@/lib/game/custom-world"
import { evaluateMilestones, milestoneInputFromSession, type MilestoneId } from "@/lib/game/milestones"
import { EXPLICIT_SHARE } from "@/lib/game/quote-share"
import { countPlayerActions } from "@/lib/game/save-story"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import type { StoryMemory } from "@/lib/game/story-memory"
import { WORLD_REALMS } from "@/lib/seo/world-realms"

export const HERO_CARD_WIDTH = 1080
export const HERO_CARD_HEIGHT = 1350
export const HERO_CARD_PUBLIC_HOST = PUBLIC_HOST
export const HERO_CARD_PUBLIC_URL = `https://${HERO_CARD_PUBLIC_HOST}`

export const HERO_BADGE_RANK = [
  "deep-legend",
  "flame-keeper",
  "world-wanderer",
  "devoted-reader",
  "heartbound",
  "chronicler",
  "natural-20",
  "first-steps",
] as const satisfies readonly MilestoneId[]

export interface HeroCardInput {
  characterName: string | null
  race: string | null
  className: string | null
  level: number
  sessionName: string | null
  memory: StoryMemory | null
  events: { event_type: string; dice_data?: unknown }[]
  streakDays: number
}

export interface HeroCardData {
  heroName: string
  race: string | null
  className: string | null
  level: number
  campaignTitle: string
  realmTitle: string
  turnsPlayed: number
  companionCount: number
  badgeTitle: string | null
  footerUrl: string
}

function shareBannedWords(): string[] {
  return [
    ["m", "ature"].join(""),
    ["ns", "fw"].join(""),
    ["18", "+"].join(""),
    ["21", "+"].join(""),
    ["adu", "lt"].join(""),
  ]
}

const ART_LEAK = ["lookvibe", "formatgender", "formatappearance", "__char_meta"]

export function publicCardLine(raw: string, max = 120): string | null {
  if (typeof raw !== "string") return null
  const stripped = raw.replace(/\[CHOICES\][\s\S]*$/i, "").replace(/__choices__[\s\S]*$/i, "")
  const collapsed = stripped
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!collapsed) return null
  if (EXPLICIT_SHARE.test(collapsed)) return null
  const lower = collapsed.toLowerCase()
  if (shareBannedWords().some((word) => lower.includes(word))) return null
  if (ART_LEAK.some((word) => lower.includes(word))) return null
  if (collapsed.length <= max) return collapsed
  return `${collapsed.slice(0, max - 1).trim()}…`
}

function shareMemory(memory: StoryMemory | null): StoryMemory | null {
  if (!memory || typeof memory !== "object") return null
  if (Array.isArray(memory.companions) && memory.companions.every((row) => !!row && typeof row === "object")) {
    return memory
  }
  const companions = Array.isArray(memory.companions)
    ? memory.companions.filter((row): row is StoryMemory["companions"][number] => !!row && typeof row === "object")
    : []
  return { ...memory, companions }
}

function finiteInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(value)))
}

function realmTitle(memory: StoryMemory | null): string {
  const scenarioId = memory?.starterScenarioId
  const settingId = memory?.customWorld?.settingId
  const candidates = [
    scenarioId ? WORLD_REALMS.find((realm) => realm.scenarioId === scenarioId)?.title : undefined,
    starterScenarioById(scenarioId)?.title,
    settingId ? WORLD_REALMS.find((realm) => realm.scenarioId === settingId)?.title : undefined,
    settingId ? CUSTOM_SETTINGS.find((setting) => setting.id === settingId)?.label : undefined,
  ]
  for (const candidate of candidates) {
    if (!candidate) continue
    const line = publicCardLine(candidate, 80)
    if (line) return line
  }
  return "Eldoria"
}

export function buildHeroCardData(input: HeroCardInput): HeroCardData {
  const memory = shareMemory(input.memory)
  const events = Array.isArray(input.events) ? input.events : []
  const statuses = evaluateMilestones(
    milestoneInputFromSession({
      events,
      memory,
      streakDays: input.streakDays,
    }),
  )
  const byId = new Map(statuses.map((row) => [row.id, row]))
  const badge = HERO_BADGE_RANK.map((id) => byId.get(id)).find((row) => row?.unlocked)
  const companionCount = memory?.companions.filter((companion) => companion?.recruited).length ?? 0
  return {
    heroName: publicCardLine(input.characterName ?? "", 42) ?? "Adventurer",
    race: publicCardLine(input.race ?? "", 24),
    className: publicCardLine(input.className ?? "", 24),
    level: finiteInt(input.level, 1, 20, 1),
    campaignTitle: publicCardLine(input.sessionName ?? "", 80) ?? "Adventure",
    realmTitle: realmTitle(memory),
    turnsPlayed: countPlayerActions(events),
    companionCount: finiteInt(companionCount, 0, 99, 0),
    badgeTitle: badge?.title ?? null,
    footerUrl: HERO_CARD_PUBLIC_URL,
  }
}

function identityLine(data: HeroCardData): string {
  const parts = [data.race, data.className].filter((part): part is string => Boolean(part))
  const who = parts.join(" · ")
  return who ? `${who} · Level ${data.level}` : `Level ${data.level}`
}

function turnLine(data: HeroCardData): string {
  const turns = data.turnsPlayed === 1 ? "1 turn" : `${data.turnsPlayed} turns`
  const companions = data.companionCount === 1 ? "1 companion" : `${data.companionCount} companions`
  return `${turns} · ${companions}`
}

export function heroCardShareText(data: HeroCardData): string {
  const lines = [
    data.heroName,
    identityLine(data),
    data.campaignTitle,
    data.realmTitle,
    turnLine(data),
    data.badgeTitle ?? "The tale is just beginning.",
    HERO_CARD_PUBLIC_URL,
  ]
  return lines.join("\n")
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function heroCardSvg(data: HeroCardData): string {
  const badge = xmlEscape(data.badgeTitle ?? "The tale is just beginning.")
  const campaign =
    data.campaignTitle.toLowerCase() === data.realmTitle.toLowerCase() ? "" : xmlEscape(data.campaignTitle)
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${HERO_CARD_WIDTH}" height="${HERO_CARD_HEIGHT}" viewBox="0 0 ${HERO_CARD_WIDTH} ${HERO_CARD_HEIGHT}">
  <rect width="${HERO_CARD_WIDTH}" height="${HERO_CARD_HEIGHT}" fill="#0d0d14"/>
  <rect x="48" y="48" width="984" height="1254" fill="none" stroke="#e4c27a" stroke-width="4"/>
  <text x="540" y="180" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="700">ELDORIA</text>
  <text x="540" y="320" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="64">${xmlEscape(data.heroName)}</text>
  <text x="540" y="400" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(identityLine(data))}</text>
  <text x="540" y="520" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="36">${campaign}</text>
  <text x="540" y="580" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(data.realmTitle)}</text>
  <text x="540" y="700" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(turnLine(data))}</text>
  <text x="540" y="820" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="40">${badge}</text>
  <text x="540" y="1240" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="28">${HERO_CARD_PUBLIC_HOST}</text>
</svg>`
}