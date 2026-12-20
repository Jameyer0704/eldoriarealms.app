export type InteractSubmitGate = {
  tryBegin: () => boolean
  end: () => void
  setTurnPending: (pending: boolean) => void
}

export function createInteractSubmitGate(options?: {
  debounceMs?: number
  now?: () => number
}): InteractSubmitGate {
  const debounceMs = options?.debounceMs ?? 250
  const now = options?.now ?? (() => Date.now())
  let locked = false
  let turnPending = false
  let lastStartedAt = Number.NEGATIVE_INFINITY

  return {
    tryBegin() {
      if (locked || turnPending) return false
      const t = now()
      if (t - lastStartedAt < debounceMs) return false
      locked = true
      lastStartedAt = t
      return true
    },
    end() {
      locked = false
    },
    setTurnPending(pending: boolean) {
      turnPending = pending
    },
  }
}
