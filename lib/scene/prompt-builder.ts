import type { PortraitMood } from "@/lib/art/eldoria-plates"
import { locationPlateVariant } from "@/lib/art/eldoria-plates"
import {
  BEAT_TOKENS,
  LOCATION_PLATE_TOKENS,
  MOOD_TOKENS,
  NEGATIVE_LOCK,
  POSE_TOKENS,
  STYLE_LOCK_BASE,
  TENSION_TOKENS,
  TIME_TOKENS,
  tierModifier,
  tierNegatives,
} from "@/lib/scene/style-lock"
import type { ReferenceSheet } from "@/lib/scene/reference-sheets"
import type { SceneSpec } from "@/lib/scene/types"

export type ScenePromptPackage = {
  prompt: string
  negative: string
  references: Array<{ label: string; imagePath?: string }>
  seed: number
}

function locationTokens(spec: SceneSpec): string {
  const variant = locationPlateVariant(String(spec.locationId), spec.timeOfDay)
  const place =
    LOCATION_PLATE_TOKENS[spec.locationSlug]?.[variant] ??
    `${spec.locationSlug.replaceAll("-", " ")}, fantasy romantasy location`
  const time = TIME_TOKENS[spec.timeOfDay]
  const dayClause = spec.timeOfDay === "morning" ? `day ${spec.day}` : ""
  const room = spec.roomId ? `room ${spec.roomId}` : ""
  return [place, time, dayClause, room].filter(Boolean).join(", ")
}

function characterLine(
  spec: SceneSpec,
  character: SceneSpec["characters"][number],
  sheet: ReferenceSheet,
): string {
  const set = sheet.outfitSets[character.outfitSet] ?? sheet.outfitSets[sheet.defaultOutfit]
  const outfitTokens = set?.tokens ?? "fantasy attire, fully covered"
  const wounds =
    character.visibleWounds && character.visibleWounds.length > 0
      ? `, visible wounds: ${character.visibleWounds.join(", ")}`
      : ""
  return `${character.position}: ${sheet.lockedTokens.join(", ")}, wearing ${outfitTokens}, ${POSE_TOKENS[character.pose]}, expression ${MOOD_TOKENS[character.mood as PortraitMood]}${wounds}`
}

export function buildScenePrompt(
  spec: SceneSpec,
  refSheets: Record<string, ReferenceSheet>,
): ScenePromptPackage {
  const modifier = tierModifier(spec.tier)
  const parts: string[] = [
    `${STYLE_LOCK_BASE}, ${modifier}`,
    locationTokens(spec),
  ]

  for (const character of spec.characters) {
    const sheet = refSheets[character.refSheetId]
    if (!sheet) continue
    parts.push(characterLine(spec, character, sheet))
  }

  parts.push(
    `${TENSION_TOKENS[spec.mood.tension]}, ${BEAT_TOKENS[spec.mood.beat]}`,
    `aspect ratio ${spec.aspect}, characters clearly separated and countable, faces visible`,
    "no text, no letters, no watermark",
  )

  const negativeParts = [NEGATIVE_LOCK, tierNegatives(spec.tier)]
  for (const character of spec.characters) {
    const sheet = refSheets[character.refSheetId]
    if (!sheet) continue
    for (const line of sheet.doNotChange) {
      negativeParts.push(`do not change ${line}`)
    }
  }

  const references = spec.characters.map((c) => {
    const sheet = refSheets[c.refSheetId]
    const imagePath = sheet?.repoReferenceImages?.[c.mood] ?? sheet?.repoReferenceImages?.neutral
    return { label: `Reference = ${sheet?.name ?? c.id}`, imagePath }
  })

  const seed =
    spec.characters.find((c) => c.id !== "player")?.id === "ysra_venn"
      ? (refSheets["ysra-venn"]?.seed ?? 42)
      : 42_019

  return {
    prompt: parts.join(". "),
    negative: negativeParts.filter(Boolean).join(", "),
    references,
    seed: typeof seed === "number" ? seed : 42_019,
  }
}