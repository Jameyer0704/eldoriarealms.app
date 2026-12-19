import {
  CANON_FACTION_IDS,
  FACTION_JOIN_MIN_REP,
  FACTION_LEAVE_REP_PENALTY,
  HOME_TIER_COST_GP,
  MAX_ACTIVE_JOBS,
  MAX_CRAFT_BONUS,
  MAX_CRAFT_RARITY,
  MAX_DECOR_TAGS,
  MAX_HOMES,
  MAX_JOB_PAY_GP,
  MAX_PROCEDURAL_LOCATIONS,
} from "./constants"
import {
  clampOpenWorldGoldGain,
  isRestrictedPlotLocation,
} from "./guardrails"
import type { HomeTier } from "./types"
import {
  POLY_CONDITIONAL_NPC_IDS,
  POLY_EXCLUSIVE_PREF_NPC_IDS,
  POLY_OPEN_NPC_IDS,
  POLY_TRUST_FLOOR,
} from "./stub-npcs"
import type {
  OpenWorldApplyContext,
  OpenWorldApplyResult,
  OpenWorldState,
  ParsedOpenWorldTag,
  PlayerHome,
  ProceduralLocation,
} from "./types"
import { emptyOpenWorldState } from "./state"

function slug4(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return (h % 0xffff).toString(16).padStart(4, "0")
}

function plocId(name: string, turn: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40)
  return `ploc_${slug}_${slug4(`${name}:${turn}`)}`
}

function isCanonFaction(id: string): boolean {
  return (CANON_FACTION_IDS as readonly string[]).includes(id)
}

function partner(ctx: OpenWorldApplyContext, npcId: string) {
  return ctx.partners.find((p) => p.npcId === npcId)
}

function belovedOk(p: { stage: string; affection: number; trust: number; tension: number }) {
  return (
    p.stage === "beloved" &&
    p.affection >= 8 &&
    p.trust >= 5 &&
    p.tension < 3
  )
}

function polyConsentOk(npcId: string, snap: { trust: number }) {
  if (POLY_OPEN_NPC_IDS.has(npcId)) return true
  if (POLY_CONDITIONAL_NPC_IDS.has(npcId) && snap.trust >= POLY_TRUST_FLOOR) return true
  if (POLY_EXCLUSIVE_PREF_NPC_IDS.has(npcId)) return false
  return snap.trust >= POLY_TRUST_FLOOR
}

function evictProceduralLru(state: OpenWorldState): ProceduralLocation[] {
  const list = [...state.proceduralLocations]
  if (list.length < MAX_PROCEDURAL_LOCATIONS) return list
  const unvisited = list.filter((p) => p.visitedCount === 0).sort((a, b) => a.createdTurn - b.createdTurn)
  const drop = unvisited[0] ?? list.sort((a, b) => a.createdTurn - b.createdTurn)[0]
  return list.filter((p) => p.id !== drop?.id)
}

function applyOne(
  state: OpenWorldState,
  tag: ParsedOpenWorldTag,
  ctx: OpenWorldApplyContext,
  acc: Pick<OpenWorldApplyResult, "goldDelta" | "reputationDelta">,
): { ok: true; state: OpenWorldState } | { ok: false; reason: string } {
  switch (tag.tag) {
    case "PLOC_NEW": {
      if (isRestrictedPlotLocation(tag.name, ctx.lockedLocationIds)) {
        return { ok: false, reason: "restricted_plot_dungeon" }
      }
      let list = evictProceduralLru(state)
      const id = plocId(tag.name, ctx.currentTurn)
      if (list.some((p) => p.name.toLowerCase() === tag.name.toLowerCase())) {
        return { ok: false, reason: "duplicate_ploc" }
      }
      const ploc: ProceduralLocation = {
        id,
        name: tag.name,
        regionId: tag.regionId,
        kind: tag.kind,
        parentLocationId: ctx.currentLocationId,
        atmosphereDay: tag.atmosphereDay,
        atmosphereNight: tag.atmosphereNight,
        createdTurn: ctx.currentTurn,
        visitedCount: 0,
      }
      list = [...list, ploc]
      return { ok: true, state: { ...state, proceduralLocations: list } }
    }
    case "HOME": {
      if (tag.action === "buy") {
        const tier = tag.detail.toLowerCase() as HomeTier
        if (!HOME_TIER_COST_GP[tier]) return { ok: false, reason: "invalid_home_tier" }
        const cost = HOME_TIER_COST_GP[tier]
        if (tag.costGp !== cost) return { ok: false, reason: "home_cost_mismatch" }
        if (ctx.goldGp + acc.goldDelta < cost) return { ok: false, reason: "insufficient_gold" }
        if (state.homes.length >= MAX_HOMES) return { ok: false, reason: "home_cap" }
        const home: PlayerHome = {
          id: tag.homeId || `home_${ctx.currentTurn}`,
          name: tag.homeId || "Player home",
          locationId: ctx.currentLocationId,
          tier,
          decor: [],
          residentNpcIds: [],
          acquiredTurn: ctx.currentTurn,
        }
        acc.goldDelta -= cost
        return { ok: true, state: { ...state, homes: [...state.homes, home] } }
      }
      if (tag.action === "decor") {
        const home = state.homes.find((h) => h.id === tag.homeId)
        if (!home) return { ok: false, reason: "unknown_home" }
        if (home.decor.length >= MAX_DECOR_TAGS) return { ok: false, reason: "decor_cap" }
        if (tag.costGp > 0 && ctx.goldGp + acc.goldDelta < tag.costGp) {
          return { ok: false, reason: "insufficient_gold" }
        }
        if (tag.costGp > 0) acc.goldDelta -= tag.costGp
        const homes = state.homes.map((h) =>
          h.id === home.id ? { ...h, decor: [...h.decor, tag.detail].slice(0, MAX_DECOR_TAGS) } : h,
        )
        return { ok: true, state: { ...state, homes } }
      }
      if (tag.action === "invite") {
        const home = state.homes.find((h) => h.id === tag.homeId)
        if (!home) return { ok: false, reason: "unknown_home" }
        if (!state.bondedPartnerIds.includes(tag.detail)) {
          return { ok: false, reason: "invite_requires_bond" }
        }
        const homes = state.homes.map((h) =>
          h.id === home.id
            ? { ...h, residentNpcIds: [...new Set([...h.residentNpcIds, tag.detail])] }
            : h,
        )
        return { ok: true, state: { ...state, homes } }
      }
      return { ok: false, reason: "unknown_home_action" }
    }
    case "FACTION": {
      if (!isCanonFaction(tag.factionId)) return { ok: false, reason: "unknown_faction" }
      const rep = ctx.reputation[tag.factionId] ?? 0
      let factions = [...state.factions]
      if (tag.action === "join") {
        if (rep < FACTION_JOIN_MIN_REP) return { ok: false, reason: "reputation_too_low" }
        const active = factions.find((f) => f.factionId === tag.factionId && f.rank > 0)
        if (active) return { ok: false, reason: "already_member" }
        factions = [
          ...factions.filter((f) => f.factionId !== tag.factionId),
          { factionId: tag.factionId, rank: 1, joinedTurn: ctx.currentTurn },
        ]
        return { ok: true, state: { ...state, factions } }
      }
      if (tag.action === "rank_up") {
        const row = factions.find((f) => f.factionId === tag.factionId && f.rank > 0)
        if (!row || row.rank >= 4) return { ok: false, reason: "cannot_rank_up" }
        if (rep < row.rank + 1) return { ok: false, reason: "reputation_too_low" }
        factions = factions.map((f) =>
          f.factionId === tag.factionId ? { ...f, rank: (f.rank + 1) as 1 | 2 | 3 | 4 } : f,
        )
        return { ok: true, state: { ...state, factions } }
      }
      if (tag.action === "leave") {
        const row = factions.find((f) => f.factionId === tag.factionId && f.rank > 0)
        if (!row) return { ok: false, reason: "not_a_member" }
        factions = factions.map((f) =>
          f.factionId === tag.factionId
            ? { ...f, rank: 0, leftTurn: ctx.currentTurn }
            : f,
        )
        acc.reputationDelta[tag.factionId] =
          (acc.reputationDelta[tag.factionId] ?? 0) - FACTION_LEAVE_REP_PENALTY
        return { ok: true, state: { ...state, factions } }
      }
      return { ok: false, reason: "unknown_faction_action" }
    }
    case "REL_MODEL": {
      if (tag.model === "exclusive") {
        if (!tag.npcId) return { ok: false, reason: "exclusive_needs_partner" }
        const snap = partner(ctx, tag.npcId)
        if (!snap?.romanceable) return { ok: false, reason: "not_romanceable" }
        return {
          ok: true,
          state: {
            ...state,
            relationshipModel: "exclusive",
            primaryPartnerId: tag.npcId,
          },
        }
      }
      if (tag.model === "polyamorous") {
        if (!tag.npcId) {
          return { ok: true, state: { ...state, relationshipModel: "polyamorous" } }
        }
        const snap = partner(ctx, tag.npcId)
        if (!snap) return { ok: false, reason: "unknown_partner" }
        if (!polyConsentOk(tag.npcId, { trust: snap.trust })) {
          return { ok: false, reason: "poly_declined" }
        }
        return { ok: true, state: { ...state, relationshipModel: "polyamorous" } }
      }
      return { ok: false, reason: "invalid_rel_model" }
    }
    case "BOND_VOW": {
      const snap = partner(ctx, tag.npcId)
      if (!snap || !belovedOk(snap)) return { ok: false, reason: "not_beloved" }
      if (
        state.relationshipModel === "exclusive" &&
        state.primaryPartnerId &&
        state.primaryPartnerId !== tag.npcId &&
        state.bondedPartnerIds.length > 0
      ) {
        return { ok: false, reason: "exclusive_conflict" }
      }
      const bonded = [...new Set([...state.bondedPartnerIds, tag.npcId])]
      return { ok: true, state: { ...state, bondedPartnerIds: bonded } }
    }
    case "JOB": {
      if (tag.action === "take") {
        if (state.jobs.length >= MAX_ACTIVE_JOBS) return { ok: false, reason: "job_cap" }
        if (tag.payGp > MAX_JOB_PAY_GP) return { ok: false, reason: "pay_too_high" }
        const job = {
          id: tag.jobId,
          title: tag.jobId,
          locationId: ctx.currentLocationId,
          payGp: tag.payGp,
          lastWorkedDay: -1,
        }
        return { ok: true, state: { ...state, jobs: [...state.jobs, job] } }
      }
      if (tag.action === "work") {
        const job = state.jobs.find((j) => j.id === tag.jobId)
        if (!job) return { ok: false, reason: "unknown_job" }
        if (tag.payGp > MAX_JOB_PAY_GP) return { ok: false, reason: "pay_too_high" }
        if (job.lastWorkedDay >= ctx.clockDay) return { ok: false, reason: "job_daily_cap" }
        const pay = clampOpenWorldGoldGain(tag.payGp)
        const jobs = state.jobs.map((j) =>
          j.id === job.id ? { ...j, lastWorkedDay: ctx.clockDay } : j,
        )
        acc.goldDelta += pay
        return { ok: true, state: { ...state, jobs } }
      }
      if (tag.action === "quit") {
        return {
          ok: true,
          state: { ...state, jobs: state.jobs.filter((j) => j.id !== tag.jobId) },
        }
      }
      return { ok: false, reason: "unknown_job_action" }
    }
    case "CRAFT": {
      const rarity = tag.rarity
      const order = ["common", "uncommon", "rare", "very_rare", "legendary"]
      const rarityIdx = order.indexOf(rarity)
      const capIdx = order.indexOf(MAX_CRAFT_RARITY)
      if (rarityIdx < 0 || rarityIdx > capIdx) {
        return { ok: false, reason: "rarity_too_high" }
      }
      if (tag.bonusNum > MAX_CRAFT_BONUS) return { ok: false, reason: "bonus_too_high" }
      if (state.lastCraftDay === ctx.clockDay) return { ok: false, reason: "craft_daily_cap" }
      return {
        ok: true,
        state: {
          ...state,
          craftedItemsCount: state.craftedItemsCount + 1,
          lastCraftDay: ctx.clockDay,
        },
      }
    }
    default:
      return { ok: false, reason: "unknown_tag" }
  }
}

export function applyOpenWorldTags(
  initial: OpenWorldState | undefined,
  tags: readonly ParsedOpenWorldTag[],
  ctx: OpenWorldApplyContext,
): OpenWorldApplyResult {
  let state = initial ? { ...initial } : emptyOpenWorldState()
  const accepted: ParsedOpenWorldTag[] = []
  const rejected: OpenWorldApplyResult["rejected"] = []
  const acc = { goldDelta: 0, reputationDelta: {} as Record<string, number> }

  for (const tag of tags) {
    const result = applyOne(state, tag, ctx, acc)
    if (result.ok) {
      state = result.state
      accepted.push(tag)
    } else {
      rejected.push({ tag, reason: result.reason })
    }
  }

  return {
    state,
    goldDelta: acc.goldDelta,
    reputationDelta: acc.reputationDelta,
    accepted,
    rejected,
  }
}