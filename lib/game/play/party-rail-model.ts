import { shippedBoardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { resolveStagePortrait } from "@/lib/art/stage-portraits"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"
import type { Player } from "@/lib/types"

const CLASS_PRESET: Record<string, string> = {
  fighter: "/creator/v1/presets/preset-knight.webp",
  knight: "/creator/v1/presets/preset-knight.webp",
  rogue: "/creator/v1/presets/preset-shadow.webp",
  ranger: "/creator/v1/presets/preset-wanderer.webp",
  wizard: "/creator/v1/presets/preset-scholar.webp",
  mage: "/creator/v1/presets/preset-scholar.webp",
  cleric: "/creator/v1/presets/preset-devoted.webp",
  bard: "/creator/v1/presets/preset-wanderer.webp",
  sorcerer: "/creator/v1/presets/preset-enchantress.webp",
  warlock: "/creator/v1/presets/preset-enchantress.webp",
}

export function playHeroPortraitSrc(player: Player, fallback?: string): string | undefined {
  if (fallback) return fallback
  const named = shippedBoardPortraitSrc(player.character_name || "hero", "neutral")
  if (named) return named
  const cls = (player.character_class || "fighter").trim().toLowerCase()
  return CLASS_PRESET[cls] ?? "/creator/v1/presets/preset-knight.webp"
}

function portraitSlugFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function exploreSpritePortrait(slug: string): string | undefined {
  if (!slug) return undefined
  return `/images/eldoria/cartoon/explore/sprites/npc-${slug}-idle-down.webp`
}

function talkPortraitSrc(talk: StageTalkTarget): string | undefined {
  const slug = portraitSlugFromName(talk.name)
  return (
    resolveStagePortrait(talk.npcId, "neutral", talk.name).src ??
    resolveStagePortrait(talk.name, "neutral", talk.name).src ??
    resolveStagePortrait(slug, "neutral", talk.name).src ??
    exploreSpritePortrait(slug) ??
    exploreSpritePortrait(talk.npcId.replaceAll("_", "-")) ??
    undefined
  )
}

export function playPartyRailMembers(input: {
  currentPlayer: Player
  allPlayers: Player[]
  talkTargets: StageTalkTarget[]
  heroSrc?: string
}) {
  const hero = {
    id: input.currentPlayer.id,
    name: input.currentPlayer.character_name || "Hero",
    portraitSrc: playHeroPortraitSrc(input.currentPlayer, input.heroSrc),
    hp: input.currentPlayer.hit_points,
    maxHp: input.currentPlayer.max_hit_points,
    leader: true,
  }
  const allies = input.allPlayers
    .filter((player) => player.id !== input.currentPlayer.id)
    .map((player) => ({
      id: player.id,
      name: player.character_name || "Companion",
      portraitSrc: shippedBoardPortraitSrc(player.character_name || "hero", "neutral") || undefined,
      hp: player.hit_points,
      maxHp: player.max_hit_points,
    }))
  const present = input.talkTargets.slice(0, 2).map((talk) => {
    return {
      id: talk.npcId,
      name: talk.name,
      portraitSrc: talkPortraitSrc(talk),
      hp: 0,
      maxHp: 0,
      present: true,
    }
  })
  return [hero, ...allies, ...present].slice(0, 3)
}
