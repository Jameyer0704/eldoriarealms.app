type AudioSceneLike = {
  sound?: {
    play?: (name: string, config?: { volume?: number }) => unknown
  }
  input?: {
    once?: (event: string, handler: () => void) => unknown
  }
}

export function createAudio(scene: unknown) {
  const audioScene = (scene ?? {}) as AudioSceneLike
  let muted = false
  let unlocked = false
  let ambientName: string | null = null
  let ambientVol = 0

  const unlock = () => {
    unlocked = true
  }
  audioScene.input?.once?.("pointerdown", unlock)

  return {
    sfx(name: string) {
      if (muted) return
      unlocked = true
      audioScene.sound?.play?.(name)
    },
    setAmbient(name: string, vol: number) {
      ambientName = name
      ambientVol = vol
      if (muted || !unlocked) return
      audioScene.sound?.play?.(name, { volume: vol })
    },
    mute(nextMuted: boolean) {
      muted = nextMuted
    },
    unlock,
    get muted() {
      return muted
    },
    get ambient() {
      return { name: ambientName, vol: ambientVol }
    },
  }
}
