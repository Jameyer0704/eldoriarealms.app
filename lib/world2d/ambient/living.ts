import { createWorldClock, type WorldClockState } from "@/lib/world2d/ambient/clock"
import { applyWorldTintOrFallback, publishTimeOfDay, worldTintFor } from "@/lib/world2d/ambient/tint"

export type LivingWorldHandle = {
  update(dtMs: number): WorldClockState
  destroy(): void
  clock: () => WorldClockState
}

let activeClock = createWorldClock(14)

export function getLivingWorldClock(): WorldClockState {
  return activeClock.state()
}

export function setLivingWorldHour(hour: number): WorldClockState {
  return activeClock.setHour(hour)
}

/** Day/night clock used by startAmbient. Weather, wildlife, and events land after the slice. */
export function startLivingWorld(scene: unknown): LivingWorldHandle {
  activeClock = createWorldClock(14)
  let destroyed = false

  const apply = (state: WorldClockState) => {
    publishTimeOfDay(scene, state.timeOfDay, state.hour)
    applyWorldTintOrFallback(scene, worldTintFor(state.timeOfDay, state.hour))
  }

  apply(activeClock.state())

  return {
    clock: () => activeClock.state(),
    update(dtMs: number) {
      if (destroyed) return activeClock.state()
      const state = activeClock.advance(dtMs)
      apply(state)
      return state
    },
    destroy() {
      destroyed = true
    },
  }
}
