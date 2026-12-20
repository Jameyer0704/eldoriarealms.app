type ParticleLike = {
  setDepth?: (depth: number) => unknown
  setPosition?: (x: number, y: number) => unknown
  destroy?: () => void
  x?: number
  y?: number
}

type AmbientSceneLike = {
  add?: {
    circle?: (x: number, y: number, radius: number, color?: number, alpha?: number) => ParticleLike
  }
}

type AmbientObject = {
  type?: string
  class?: string
  x: number
  y: number
}

export function startAmbient(scene: unknown, map: unknown, objects: unknown) {
  void map
  const ambientScene = (scene ?? {}) as AmbientSceneLike
  const raw = Array.isArray(objects) ? (objects as AmbientObject[]) : []
  const particles: Array<{ sprite: ParticleLike; homeX: number; homeY: number; phase: number }> = []

  const sources =
    raw.filter((obj) => {
      const kind = String(obj.type || obj.class || "").toLowerCase()
      return kind === "ambient" || kind === "light"
    }) ?? []

  const seeds = sources.length > 0 ? sources : [{ x: 48, y: 48, type: "ambient" }]
  for (const [index, source] of seeds.entries()) {
    const sprite = ambientScene.add?.circle?.(source.x, source.y - 8, 2, 0xd7ecff, 0.55)
    sprite?.setDepth?.(2)
    if (sprite) particles.push({ sprite, homeX: source.x, homeY: source.y - 8, phase: index })
  }

  let elapsed = 0
  return {
    update(dt: number, player: { x: number; y: number }) {
      elapsed += Math.max(0, dt)
      for (const particle of particles) {
        particle.phase += dt / 400
        const x = particle.homeX + Math.sin(particle.phase) * 6
        const y = particle.homeY + Math.cos(particle.phase * 1.3) * 4
        particle.sprite.setPosition?.(x, y)
        particle.sprite.x = x
        particle.sprite.y = y
      }
      void player
      void elapsed
    },
    destroy() {
      for (const particle of particles) particle.sprite.destroy?.()
      particles.length = 0
    },
  }
}
