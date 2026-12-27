/** Mulberry32: deterministic 32-bit seed → [0, 1). */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export const WORLD2D_SPAWN_SEED_PREFIX = "eldoria.world2d.spawnSeed."

type SeedStore = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function sessionStore(): SeedStore | null {
  try {
    if (typeof sessionStorage === "undefined") return null
    return sessionStorage
  } catch {
    return null
  }
}

/** Seed stored per game session so reloads stay deterministic. */
export function getOrCreateSessionSpawnSeed(
  sessionId: string,
  store: SeedStore | null = sessionStore(),
): number {
  const fallback = hashSeed(`world2d-spawn:${sessionId || "anon"}`)
  if (!store) return fallback
  const key = WORLD2D_SPAWN_SEED_PREFIX + (sessionId || "anon")
  const existing = store.getItem(key)
  if (existing && /^\d+$/.test(existing)) return Number(existing) >>> 0
  store.setItem(key, String(fallback))
  return fallback
}
