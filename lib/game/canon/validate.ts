import type {
  CanonTurnMechanics,
  CanonValidationResult,
  ParseCanonTagsResult,
  StoryMemoryWithCanon,
} from "@/lib/game/canon/types"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { buildFlagAllowlist } from "@/lib/game/canon/flags-allowlist"

export function validateTurnAgainstCanon(
  memory: StoryMemoryWithCanon,
  tags: ParseCanonTagsResult,
  mechanics: CanonTurnMechanics,
): CanonValidationResult {
  const state = hydrateCanonFields(memory)
  const dead = new Set(state.world.deadNpcIds)
  const rejected: CanonValidationResult["rejected"] = []
  const violations: CanonValidationResult["violations"] = []
  const accepted: ParseCanonTagsResult = {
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

  const inventory = new Set(mechanics.inventoryStoryItemIds)
  const combatTurn =
    mechanics.damageTaken > 0 || mechanics.healed > 0 || tags.boss.length > 0

  for (const w of tags.wounds) {
    if (w.action === "add" && !combatTurn) {
      rejected.push({ tag: w.raw, reason: "wound_add_without_combat" })
      continue
    }
    if (w.action === "heal" && mechanics.healed <= 0 && !mechanics.shortRest && !mechanics.longRest) {
      rejected.push({ tag: w.raw, reason: "wound_heal_without_heal" })
      continue
    }
    accepted.wounds.push(w)
  }

  for (const v of tags.vows) {
    if (dead.has(v.npcId)) {
      rejected.push({ tag: v.raw, reason: "dead_npc" })
      violations.push({ code: "canon_violation:dead_npc", detail: v.npcId })
      continue
    }
    accepted.vows.push(v)
  }

  for (const f of tags.flags) {
    const allow = buildFlagAllowlist(state)
    if (!allow.has(f.key)) {
      rejected.push({ tag: f.raw, reason: "flag_not_allowlisted" })
      continue
    }
    accepted.flags.push(f)
  }

  for (const item of tags.itemUsed) {
    if (!inventory.has(item.storyItemId)) {
      rejected.push({ tag: item.raw, reason: "item_not_owned" })
      continue
    }
    accepted.itemUsed.push(item)
  }

  for (const b of tags.boss) {
    const row = state.world.bosses[b.bossId]
    if (!row) {
      rejected.push({ tag: b.raw, reason: "unknown_boss" })
      continue
    }
    if (row.status === "defeated" || row.status === "spared" || row.status === "escaped") {
      rejected.push({ tag: b.raw, reason: "boss_terminal" })
      continue
    }
    if (b.action === "damage" && typeof b.amount === "number") {
      if (b.amount < 0) {
        rejected.push({ tag: b.raw, reason: "boss_damage_negative" })
        continue
      }
    }
    accepted.boss.push(b)
  }

  accepted.facts = tags.facts.slice(0, 2)
  accepted.quests = tags.quests
  accepted.callbacks = tags.callbacks

  return { accepted, rejected, violations }
}