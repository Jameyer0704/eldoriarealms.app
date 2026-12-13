import { parseArchivedAt, sanitizeCampaignTitle } from "@/lib/game/campaign-library"
import { MILESTONE_IDS } from "@/lib/game/milestones"
import { parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"

const SESSION_STATUSES = ["waiting", "playing", "paused", "finished"] as const
type SessionStatus = (typeof SESSION_STATUSES)[number]

export interface OwnedCampaignSource {
  sessionId: string
  title: string
  status: SessionStatus
  archivedAt: string | null
  updatedAtMs: number
  turnCount: number
  companionsMet: number
}

export interface AdventurerStats {
  activeCampaigns: number
  archivedCampaigns: number
  totalCampaigns: number
  totalTurns: number
  companionsMet: number
  unlockedMilestones: number
  milestoneTotal: number
  latest: { sessionId: string; title: string } | null
}

function finiteFloor(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.floor(value))
}

export function countRecruitedCompanions(memory: StoryMemory | null): number {
  if (!memory || !Array.isArray(memory.companions)) return 0
  const seen = new Set<string>()
  for (const row of memory.companions) {
    if (!row || row.recruited !== true) continue
    if (typeof row.name !== "string" || !row.name.trim()) continue
    const id =
      typeof row.id === "string" && row.id.trim()
        ? row.id.trim().toLowerCase()
        : row.name.trim().toLowerCase()
    seen.add(id)
  }
  return seen.size
}

export function ownedCampaignFromRow(row: {
  id: string
  name: string
  status: string
  updatedAt: Date | string | null
  storyMemory: unknown
  turnCount: number
}): OwnedCampaignSource {
  let memory: StoryMemory | null = null
  try {
    memory = parseStoryMemory(row.storyMemory)
  } catch {
    memory = null
  }
  const archivedAt = parseArchivedAt(memory?.archivedAt) ?? null
  const status = (SESSION_STATUSES as readonly string[]).includes(row.status)
    ? (row.status as SessionStatus)
    : "finished"
  const updatedAtMs =
    row.updatedAt instanceof Date
      ? row.updatedAt.getTime()
      : typeof row.updatedAt === "string"
        ? Date.parse(row.updatedAt)
        : 0
  return {
    sessionId: row.id,
    title: sanitizeCampaignTitle(row.name) ?? "Adventure",
    status,
    archivedAt,
    updatedAtMs: Number.isNaN(updatedAtMs) ? 0 : updatedAtMs,
    turnCount: finiteFloor(row.turnCount),
    companionsMet: countRecruitedCompanions(memory),
  }
}

export function buildAdventurerStats(input: {
  campaigns: readonly OwnedCampaignSource[]
  unlockedMilestones: number
}): AdventurerStats {
  let activeCampaigns = 0
  let archivedCampaigns = 0
  let totalTurns = 0
  let companionsMet = 0
  const resumable: OwnedCampaignSource[] = []
  for (const campaign of input.campaigns) {
    totalTurns += finiteFloor(campaign.turnCount)
    companionsMet += finiteFloor(campaign.companionsMet)
    if (campaign.archivedAt) archivedCampaigns += 1
    else activeCampaigns += 1
    if (!campaign.archivedAt && campaign.status !== "finished") resumable.push(campaign)
  }
  resumable.sort((a, b) => {
    if (b.updatedAtMs !== a.updatedAtMs) return b.updatedAtMs - a.updatedAtMs
    return a.sessionId.localeCompare(b.sessionId)
  })
  const top = resumable[0]
  const unlocked = finiteFloor(input.unlockedMilestones)
  return {
    activeCampaigns,
    archivedCampaigns,
    totalCampaigns: activeCampaigns + archivedCampaigns,
    totalTurns,
    companionsMet,
    unlockedMilestones: Math.min(MILESTONE_IDS.length, unlocked),
    milestoneTotal: MILESTONE_IDS.length,
    latest: top ? { sessionId: top.sessionId, title: top.title } : null,
  }
}