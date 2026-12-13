export type DifficultyMode = "story" | "standard" | "hard"

export function parseDifficultyMode(raw: unknown): DifficultyMode {
  if (raw === "story" || raw === "hard") return raw
  return "standard"
}

export function scaleIncomingDamage(mode: DifficultyMode, damage: number): number {
  if (!Number.isInteger(damage) || damage <= 0) return 0
  if (mode === "story") return Math.max(1, Math.floor(damage / 2))
  if (mode === "hard") return Math.max(1, Math.floor((damage * 5) / 4))
  return damage
}

export function scaleEnemyAc(mode: DifficultyMode, ac: number): number {
  const base = Number.isInteger(ac) ? ac : 12
  const delta = mode === "story" ? -2 : mode === "hard" ? 2 : 0
  return Math.max(8, base + delta)
}

export function scaleXpGain(mode: DifficultyMode, xp: number): number {
  if (!Number.isInteger(xp) || xp <= 0) return 0
  if (mode === "hard") return Math.max(1, Math.floor((xp * 5) / 4))
  return xp
}

export interface DefeatRecovery {
  hitPoints: number
  rescuesUsed: number
  kind: "rescue" | "second-wind" | "hard-fall"
  message: string
}

export function recoverFromDefeat(input: {
  mode: DifficultyMode
  characterName: string
  maxHitPoints: number
  rescuesUsed: number
}): DefeatRecovery {
  const maxHp = Math.max(1, Math.trunc(input.maxHitPoints) || 1)
  const name = input.characterName.trim() || "The hero"
  const used = Math.max(0, Math.trunc(input.rescuesUsed) || 0)

  if (input.mode === "story") {
    const hitPoints = Math.max(1, Math.floor(maxHp / 4))
    return {
      hitPoints,
      rescuesUsed: used + 1,
      kind: "rescue",
      message: `**${name} is pulled from the brink.** A companion drags them clear. They rise with ${hitPoints} HP. The fight is over; the story is not.`,
    }
  }
  if (input.mode === "hard") {
    return {
      hitPoints: 1,
      rescuesUsed: used,
      kind: "hard-fall",
      message: `**${name} falls.** The chapter does not end. They wake with 1 HP, and the victory is gone.`,
    }
  }
  if (used <= 0) {
    const hitPoints = Math.max(1, Math.floor(maxHp / 10))
    return {
      hitPoints,
      rescuesUsed: 1,
      kind: "second-wind",
      message: `**${name} finds a second wind.** They stagger up with ${hitPoints} HP. This mercy comes once.`,
    }
  }
  return {
    hitPoints: 1,
    rescuesUsed: used + 1,
    kind: "rescue",
    message: `**${name} is dragged clear.** They wake with 1 HP. The foe still stands, but the save continues.`,
  }
}