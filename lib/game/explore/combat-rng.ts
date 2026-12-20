export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededD20(encounterSeed: string, rollKey: string): number {
  const rng = mulberry32(hashSeed(`${encounterSeed}:${rollKey}`))
  return 1 + Math.floor(rng() * 20)
}

export function seededInitiative(encounterSeed: string, fighterId: string, dexMod: number): number {
  const rng = mulberry32(hashSeed(`${encounterSeed}:init:${fighterId}`))
  const face = 1 + Math.floor(rng() * 20)
  return face + dexMod
}