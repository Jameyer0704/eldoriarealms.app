export const PARTICLE_CAP_MOBILE = 24
export const PARTICLE_CAP_DESKTOP = 40

export type ParticleKind = "sparkle" | "smoke" | "firefly" | "dust"

export type PooledParticle = {
  active: boolean
  kind: ParticleKind
  x: number
  y: number
  vx: number
  vy: number
  lifeMs: number
  maxLifeMs: number
  size: number
}

export function particleCapForViewport(widthCss: number): number {
  return widthCss > 0 && widthCss < 768 ? PARTICLE_CAP_MOBILE : PARTICLE_CAP_DESKTOP
}

export function createParticlePool(cap: number): PooledParticle[] {
  const size = Math.max(0, Math.floor(cap))
  return Array.from({ length: size }, () => idleParticle())
}

export function idleParticle(): PooledParticle {
  return {
    active: false,
    kind: "dust",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    lifeMs: 0,
    maxLifeMs: 1,
    size: 2,
  }
}

export function acquireParticle(pool: PooledParticle[]): PooledParticle | null {
  for (const particle of pool) {
    if (!particle.active) {
      particle.active = true
      return particle
    }
  }
  return null
}

export function releaseParticle(particle: PooledParticle): void {
  particle.active = false
  particle.lifeMs = 0
}

export function countActiveParticles(pool: readonly PooledParticle[]): number {
  let n = 0
  for (const particle of pool) if (particle.active) n++
  return n
}

export function resetParticlePool(pool: PooledParticle[]): void {
  for (const particle of pool) releaseParticle(particle)
}
