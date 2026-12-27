export type InteractPrompt = "Talk" | "Open" | "Use"

export type InteractKind = "talk" | "open" | "use"

export type World2dInteractable = {
  id: string
  kind: InteractKind
  prompt: InteractPrompt
  x: number
  y: number
  rangePx?: number
  payload?: unknown
}

export type World2dInteractHandler = (target: World2dInteractable) => void

export type World2dInteractRegistry = {
  register: (target: World2dInteractable) => void
  unregister: (id: string) => void
  clear: () => void
  list: () => World2dInteractable[]
  nearest: (player: { x: number; y: number }, rangePx?: number) => World2dInteractable | null
  promptFor: (player: { x: number; y: number }, rangePx?: number) => InteractPrompt | null
  on: (kind: InteractKind | "*", handler: World2dInteractHandler) => () => void
  trigger: (player: { x: number; y: number }, rangePx?: number) => World2dInteractable | null
}

const DEFAULT_RANGE_PX = 56

export function promptForKind(kind: InteractKind): InteractPrompt {
  if (kind === "open") return "Open"
  if (kind === "use") return "Use"
  return "Talk"
}

export function createInteractRegistry(): World2dInteractRegistry {
  const targets = new Map<string, World2dInteractable>()
  const handlers = new Map<InteractKind | "*", Set<World2dInteractHandler>>()

  const nearest = (player: { x: number; y: number }, rangePx = DEFAULT_RANGE_PX) => {
    let best: World2dInteractable | null = null
    let bestD = rangePx
    for (const target of targets.values()) {
      const limit = target.rangePx ?? rangePx
      const d = Math.hypot(player.x - target.x, player.y - target.y)
      if (d <= limit && d <= bestD) {
        bestD = d
        best = target
      }
    }
    return best
  }

  return {
    register(target) {
      targets.set(target.id, {
        ...target,
        prompt: target.prompt ?? promptForKind(target.kind),
      })
    },
    unregister(id) {
      targets.delete(id)
    },
    clear() {
      targets.clear()
    },
    list() {
      return [...targets.values()]
    },
    nearest,
    promptFor(player, rangePx) {
      return nearest(player, rangePx)?.prompt ?? null
    },
    on(kind, handler) {
      const set = handlers.get(kind) ?? new Set()
      set.add(handler)
      handlers.set(kind, set)
      return () => {
        set.delete(handler)
      }
    },
    trigger(player, rangePx) {
      const target = nearest(player, rangePx)
      if (!target) return null
      for (const handler of handlers.get(target.kind) ?? []) handler(target)
      for (const handler of handlers.get("*") ?? []) handler(target)
      return target
    },
  }
}
