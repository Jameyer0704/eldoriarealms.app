export type World2dBootGuard = {
  next: () => number
  isCurrent: (id: number) => boolean
  invalidate: () => void
  current: () => number
}

/** Generation token so a stale StrictMode boot cannot keep a second Phaser.Game. */
export function createWorld2dBootGuard(): World2dBootGuard {
  let current = 0
  return {
    next() {
      current += 1
      return current
    },
    isCurrent(id: number) {
      return id === current && current !== 0
    },
    invalidate() {
      current += 1
    },
    current() {
      return current
    },
  }
}

export function shouldAcceptWorld2dBoot(args: {
  destroyed: boolean
  bootId: number
  guard: World2dBootGuard
}): boolean {
  return !args.destroyed && args.guard.isCurrent(args.bootId)
}
