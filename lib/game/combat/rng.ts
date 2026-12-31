import type { CombatRng } from "@/lib/game/combat/types"

export function cryptoRng(): CombatRng {
  const next = () => {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return buf[0]! / 2 ** 32
  }
  return {
    d20: () => 1 + Math.floor(next() * 20),
    die: (sides: number) => 1 + Math.floor(next() * sides),
  }
}

/** Deterministic faces for tests. Extra calls reuse the last face. */
export function sequenceRng(faces: number[]): CombatRng {
  let index = 0
  const next = () => {
    const face = faces[Math.min(index, Math.max(0, faces.length - 1))] ?? 1
    index += 1
    return face
  }
  return {
    d20: () => Math.min(20, Math.max(1, next())),
    die: (sides: number) => Math.min(sides, Math.max(1, next())),
  }
}

export function parseDiceExpr(expr: string): { count: number; sides: number; modifier: number } {
  const match = /^(\d+)d(\d+)([+-]\d+)?$/.exec(expr.trim())
  if (!match) throw new Error(`Invalid dice expression: ${expr}`)
  return {
    count: Number(match[1]),
    sides: Number(match[2]),
    modifier: Number(match[3] ?? 0),
  }
}

export function rollDiceExpr(expr: string, rng: CombatRng, critical = false): { rolls: number[]; total: number } {
  const parsed = parseDiceExpr(expr)
  const count = parsed.count * (critical ? 2 : 1)
  const rolls: number[] = []
  for (let i = 0; i < count; i++) rolls.push(rng.die(parsed.sides))
  const total = Math.max(1, rolls.reduce((sum, face) => sum + face, 0) + parsed.modifier)
  return { rolls, total }
}
