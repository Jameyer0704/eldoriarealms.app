import { CANONICAL_CLASSES } from "@/lib/game/content/classes"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { recoverFromDefeat, scaleEnemyAc, scaleIncomingDamage } from "@/lib/game/difficulty"
import { lookupMonster, defaultMonsterStats } from "@/lib/game/monsters"
import { proficiencyBonus } from "@/lib/game/progression"

const CLASS_PROFILE: Record<
  string,
  { primaryMod: number; die: number; diceCount: number; damageMod: number; ac: number }
> = {
  fighter: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 3, ac: 16 },
  wizard: { primaryMod: 3, die: 10, diceCount: 1, damageMod: 0, ac: 12 },
  rogue: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 7, ac: 14 },
  cleric: { primaryMod: 2, die: 8, diceCount: 1, damageMod: 2, ac: 18 },
  ranger: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 3, ac: 15 },
  barbarian: { primaryMod: 3, die: 12, diceCount: 1, damageMod: 3, ac: 14 },
  bard: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 3, ac: 14 },
  druid: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 0, ac: 14 },
  monk: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 3, ac: 15 },
  paladin: { primaryMod: 3, die: 8, diceCount: 1, damageMod: 3, ac: 18 },
  sorcerer: { primaryMod: 3, die: 10, diceCount: 1, damageMod: 0, ac: 12 },
  warlock: { primaryMod: 3, die: 10, diceCount: 1, damageMod: 3, ac: 14 },
}

const MONSTER_OFFENSE: Array<{
  match: string
  attackBonus: number
  die: number
  diceCount: number
  modifier: number
}> = [
  { match: "goblin", attackBonus: 4, die: 6, diceCount: 1, modifier: 2 },
  { match: "ogre", attackBonus: 6, die: 8, diceCount: 2, modifier: 4 },
  { match: "young dragon", attackBonus: 7, die: 10, diceCount: 2, modifier: 4 },
]

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function expectedDamageMilli(
  attackBonus: number,
  armorClass: number,
  die: number,
  diceCount: number,
  modifier: number,
): number {
  const normal = diceCount * (die + 1) * 500 + modifier * 1000
  const crit = diceCount * (die + 1) * 1000 + modifier * 1000
  let sum = 0
  for (let face = 1; face <= 20; face++) {
    if (face === 1) continue
    if (face === 20) sum += crit
    else if (face + attackBonus >= armorClass) sum += normal
  }
  return Math.round(sum / 20)
}

export function classCombatProfile(classId: string, level: number) {
  const row = CLASS_PROFILE[classId]
  const cls = CANONICAL_CLASSES[classId]
  if (!row || !cls) throw new Error(`unknown class ${classId}`)
  const L = Math.max(1, Math.min(20, Math.trunc(level) || 1))
  const hitDie = cls.hitDie
  const attackBonus = proficiencyBonus(L) + row.primaryMod
  const hp = hitDie + 2 + (L - 1) * (Math.floor((hitDie + 1) / 2) + 2)
  const martialExtra =
    L >= 5 && ["fighter", "barbarian", "monk", "paladin", "ranger"].includes(classId) ? 2 : 1
  return {
    attackBonus,
    die: row.die,
    diceCount: row.diceCount,
    damageMod: row.damageMod,
    ac: row.ac,
    hp,
    attacks: martialExtra,
  }
}

function monsterOffense(monsterName: string) {
  const needle = monsterName.toLowerCase()
  let best: (typeof MONSTER_OFFENSE)[number] | null = null
  for (const row of MONSTER_OFFENSE) {
    if (needle.includes(row.match) && (!best || row.match.length > best.match.length)) {
      best = row
    }
  }
  return (
    best ?? { match: "", attackBonus: 4, die: 6, diceCount: 1, modifier: 2 }
  )
}

function rollHpExpression(expression: string, rng: () => number): number {
  const m = expression.match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i)
  if (!m) return 1
  const count = Number.parseInt(m[1]!, 10)
  const sides = Number.parseInt(m[2]!, 10)
  let total = 0
  for (let i = 0; i < count; i++) {
    total += 1 + Math.floor(rng() * sides)
  }
  if (m[3] && m[4]) {
    const mod = Number.parseInt(m[4], 10)
    total += m[3] === "-" ? -mod : mod
  }
  return Math.max(1, total)
}

function rollDamage(
  rng: () => number,
  die: number,
  diceCount: number,
  modifier: number,
  crit: boolean,
): number {
  if (crit) {
    let sum = 0
    for (let i = 0; i < diceCount; i++) {
      sum += 1 + Math.floor(rng() * die)
    }
    return sum * 2 + modifier
  }
  let total = modifier
  for (let i = 0; i < diceCount; i++) {
    total += 1 + Math.floor(rng() * die)
  }
  return total
}

export function simulateEncounter(input: {
  mode: DifficultyMode
  classId: string
  level: number
  monsterName: string
  seed: number
  maxRounds?: number
}): { rounds: number; playerHpLeft: number; monsterHpLeft: number; playerWon: boolean } {
  const rng = mulberry32(input.seed)
  const maxRounds = input.maxRounds ?? 12
  const player = classCombatProfile(input.classId, input.level)
  const monsterStats = lookupMonster(input.monsterName) ?? defaultMonsterStats(input.monsterName, input.level)
  const offense = monsterOffense(input.monsterName)
  let playerHp = player.hp
  let monsterHp = rollHpExpression(monsterStats.hitDice, rng)
  const monsterAc = scaleEnemyAc(input.mode, monsterStats.ac)
  let rounds = 0
  let rescuesUsed = 0

  while (rounds < maxRounds && playerHp > 0 && monsterHp > 0) {
    rounds++
    for (let a = 0; a < player.attacks; a++) {
      const face = 1 + Math.floor(rng() * 20)
      if (face !== 1) {
        const crit = face === 20
        if (crit || face + player.attackBonus >= monsterAc) {
          monsterHp -= rollDamage(rng, player.die, player.diceCount, player.damageMod, crit)
        }
      }
      if (monsterHp <= 0) break
    }
    if (monsterHp <= 0) break

    const mFace = 1 + Math.floor(rng() * 20)
    if (mFace !== 1 && (mFace === 20 || mFace + offense.attackBonus >= player.ac)) {
      const raw = rollDamage(rng, offense.die, offense.diceCount, offense.modifier, mFace === 20)
      playerHp -= scaleIncomingDamage(input.mode, raw)
      if (playerHp <= 0) {
        const recovery = recoverFromDefeat({
          mode: input.mode,
          characterName: "Hero",
          maxHitPoints: player.hp,
          rescuesUsed,
        })
        playerHp = recovery.hitPoints
        rescuesUsed = recovery.rescuesUsed
      }
    }
  }

  return {
    rounds,
    playerHpLeft: Math.max(0, playerHp),
    monsterHpLeft: Math.max(0, monsterHp),
    playerWon: monsterHp <= 0 && playerHp > 0,
  }
}