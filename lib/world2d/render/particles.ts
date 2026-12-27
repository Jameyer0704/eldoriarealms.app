export type World2dParticleBurst = {
  x: number
  y: number
  count?: number
  color?: number
  lifespanMs?: number
  speed?: number
}

type ParticleLike = {
  setPosition?: (x: number, y: number) => unknown
  setAlpha?: (alpha: number) => unknown
  setVisible?: (visible: boolean) => unknown
  destroy?: () => void
}

type ParticleSceneLike = {
  add?: {
    circle?: (x: number, y: number, radius: number, color: number, alpha?: number) => ParticleLike
  }
  time?: { delayedCall?: (ms: number, cb: () => void) => unknown }
}

/** Tiny burst helper for WORLD/ambient. No new textures or deps. */
export function spawnWorld2dParticles(scene: ParticleSceneLike, burst: World2dParticleBurst): ParticleLike[] {
  const count = Math.max(1, Math.min(24, burst.count ?? 8))
  const color = burst.color ?? 0xf4bd6e
  const lifespan = burst.lifespanMs ?? 420
  const speed = burst.speed ?? 18
  const spawned: ParticleLike[] = []
  if (!scene.add?.circle) return spawned
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count
    const px = burst.x + Math.cos(angle) * speed * 0.15
    const py = burst.y + Math.sin(angle) * speed * 0.15
    const particle = scene.add.circle(px, py, 2, color, 0.9)
    spawned.push(particle)
    scene.time?.delayedCall?.(lifespan, () => {
      particle.setVisible?.(false)
      particle.destroy?.()
    })
  }
  return spawned
}
