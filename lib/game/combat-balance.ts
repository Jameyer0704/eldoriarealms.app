import { rollAttack } from "@/lib/game/combat"
import { mulberry32 } from "@/lib/game/explore/combat-rng"
import { CANONICAL_CLASSES } from "@/lib/game/content/classes"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { recoverFromDefeat, scaleEnemyAc, scaleIncomingDamage } from "@/lib/game/difficulty"
import { lookupMonster, defaultMonsterStats } from "@/lib/game/monsters"
import { proficiencyBonus } from "@/lib/game/progression"

const CLASS_PROFILE: Record<string, { primaryMod: number; die: number; ac: number }> = {
  fighter: { primaryMod: 3, die: 8, ac: 16 },
  wizard: { primaryMod: 3, die: 10, ac: 12 },
  rogue: { primaryMod: 3, die: 6, ac: 14 },
  cleric: { primaryMod: 3, die: 8, ac: 18 },
  ranger: { primaryMod: 3, die: 8, ac: 15 },
  barbarian: { primaryMod: 3, die: 12, ac: 14 },
  bard: { primaryMod: 3, die: 8, ac: 14 },
  druid: { primaryMod: 3, die: 8, ac: 14 },
  monk: { primaryMod: 3, die: 8, ac: 15 },
  paladin: { primaryMod: 3, die: 8, ac: 18 },
  sorcerer: { primaryMod: 3, die: 10, ac: 12 },
  warlock: { primaryMod: 3, die: 10, ac: 14 },
}

const EXTRA_ATTACK = new Set(["fighter", "barbarian", "monk", "paladin", "ranger"])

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
  classId = classId.trim().toLowerCase()
  const row = CLASS_PROFILE[classId]
  const cls = CANONICAL_CLASSES[classId]
  if (!Object.hasOwn(CLASS_PROFILE, classId) || !cls) throw new Error(`unknown class ${classId}`)
  const L = Math.max(1, Math.min(20, Math.trunc(level) || 1))
  const hitDie = cls.hitDie
  const attackBonus = proficiencyBonus(L) + row.primaryMod
  const hp = hitDie + 2 + (L - 1) * (Math.floor((hitDie + 1) / 2) + 2)
  const martial = EXTRA_ATTACK.has(classId)
  const tier = L >= 17 ? 4 : L >= 11 ? 3 : L >= 5 ? 2 : 1
  // One at-will action. Rogues trade multiple attacks for a single precision strike.
  const cantrip = !martial && classId !== "rogue"
  // A cantrip is the caster's full turn in Explore. At the Extra Attack tier,
  // add the casting modifier once and step up the die for lightly armored casters.
  const addAbilityDamage = !cantrip || classId === "warlock" || L >= 5
  const die = cantrip && L >= 5 && classId !== "cleric" ? row.die + 2 : row.die
  const diceCount = martial ? 1 : classId === "rogue" ? tier + 1 : tier
  const attacks = classId === "fighter" && L >= 11 ? (L >= 20 ? 4 : 3) : martial && L >= 5 ? 2 : 1
  return {
    attackBonus,
    die,
    diceCount,
    damageMod: addAbilityDamage ? row.primaryMod : 0,
    addAbilityDamage,
    ac: row.ac,
    hp,
    attacks,
    cantrip,
  }
}

function monsterOffense(cr: number) {
  if (cr === 0) return { attackBonus: 0, die: 4, diceCount: 1, modifier: 0 }
  if (cr <= 0.125) return { attackBonus: 3, die: 6, diceCount: 1, modifier: 1 }
  if (cr < 1) return { attackBonus: 4, die: 6, diceCount: 1, modifier: 2 }
  if (cr < 2) return { attackBonus: 5, die: 8, diceCount: 1, modifier: 3 }
  if (cr < 5) return { attackBonus: 6, die: 8, diceCount: 2, modifier: 4 }
  return { attackBonus: 7, die: 10, diceCount: 2, modifier: 4 }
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
  let total = modifier
  const count = crit ? diceCount * 2 : diceCount
  for (let i = 0; i < count; i++) {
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
  const monsterStats =
    lookupMonster(input.monsterName) ?? defaultMonsterStats(input.monsterName, input.level)
  const offense = monsterOffense(monsterStats.cr)
  let playerHp = player.hp
  let monsterHp = rollHpExpression(monsterStats.hitDice, rng)
  const monsterAc = scaleEnemyAc(input.mode, monsterStats.ac)
  let rounds = 0

  while (rounds < maxRounds && playerHp > 0 && monsterHp > 0) {
    rounds++
    for (let a = 0; a < player.attacks; a++) {
      const face = 1 + Math.floor(rng() * 20)
      const attack = rollAttack(face, player.attackBonus, monsterAc)
      if (attack.hit) {
        monsterHp -= rollDamage(
          rng,
          player.die,
          player.diceCount,
          player.damageMod,
          attack.critical,
        )
      }
      if (monsterHp <= 0) break
    }
    if (monsterHp <= 0) break

    const mFace = 1 + Math.floor(rng() * 20)
    const counter = rollAttack(mFace, offense.attackBonus, player.ac)
    if (counter.hit) {
      const raw = rollDamage(
        rng,
        offense.die,
        offense.diceCount,
        offense.modifier,
        counter.critical,
      )
      playerHp -= scaleIncomingDamage(input.mode, raw)
      if (playerHp <= 0) {
        const recovery = recoverFromDefeat({
          mode: input.mode,
          characterName: "Hero",
          maxHitPoints: player.hp,
          rescuesUsed: 0,
        })
        playerHp = recovery.hitPoints
        break // A rescue keeps the campaign alive, but ends this encounter.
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
