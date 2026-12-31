import type { AnimState } from "@/lib/world3d/types"
import {
  CROSSFADE_SECONDS,
  clipForAttack,
  clipMapFor,
  fallbackStateAfter,
  idleVariantsFor,
  isLoopingState,
  talkGesturesFor,
  type RigFamily,
} from "@/lib/world3d/actors/clips"

export interface AnimationMachineOptions {
  family: RigFamily
  attackStyle?: string
  fadeSeconds?: number
}

export interface AnimationSnapshot {
  state: AnimState
  clip: string
  previousClip: string | null
  fadeSeconds: number
  looping: boolean
  finished: boolean
}

/**
 * Crossfading animation state machine covering every AnimState.
 * Clip names resolve against the Quaternius Universal Animation Library.
 */
export class AnimationMachine {
  readonly family: RigFamily
  readonly fadeSeconds: number
  private attackStyle?: string
  private state: AnimState = "idle"
  private clip: string
  private previousClip: string | null = null
  private finished = false
  private idleIndex = 0
  private talkIndex = 0

  constructor(options: AnimationMachineOptions) {
    this.family = options.family
    this.attackStyle = options.attackStyle
    this.fadeSeconds = options.fadeSeconds ?? CROSSFADE_SECONDS
    this.clip = this.resolveClip("idle")
  }

  get current(): AnimState {
    return this.state
  }

  snapshot(): AnimationSnapshot {
    return {
      state: this.state,
      clip: this.clip,
      previousClip: this.previousClip,
      fadeSeconds: this.previousClip ? this.fadeSeconds : 0,
      looping: isLoopingState(this.state),
      finished: this.finished,
    }
  }

  setState(next: AnimState, clipOverride?: string): AnimationSnapshot {
    const clip = clipOverride ?? this.resolveClip(next)
    if (next === this.state && clip === this.clip && !this.finished) {
      return this.snapshot()
    }
    this.previousClip = this.clip
    this.state = next
    this.clip = clip
    this.finished = false
    return this.snapshot()
  }

  /** Advance idle variety without leaving the idle AnimState. */
  cycleIdle(): AnimationSnapshot {
    if (this.state !== "idle") return this.snapshot()
    const variants = idleVariantsFor(this.family)
    this.idleIndex = (this.idleIndex + 1) % variants.length
    return this.setState("idle", variants[this.idleIndex])
  }

  cycleTalkGesture(): AnimationSnapshot {
    const gestures = talkGesturesFor(this.family)
    this.talkIndex = (this.talkIndex + 1) % gestures.length
    return this.setState("talk", gestures[this.talkIndex])
  }

  markClipFinished(): AnimationSnapshot {
    this.finished = true
    if (!isLoopingState(this.state) && this.state !== "death") {
      return this.setState(fallbackStateAfter(this.state))
    }
    return this.snapshot()
  }

  resolveClip(state: AnimState): string {
    if (state === "attack") return clipForAttack(this.family, this.attackStyle)
    if (state === "idle") return idleVariantsFor(this.family)[this.idleIndex] ?? clipMapFor(this.family).idle
    if (state === "talk") return talkGesturesFor(this.family)[this.talkIndex] ?? clipMapFor(this.family).talk
    return clipMapFor(this.family)[state]
  }
}

export function coversEveryAnimState(map: Record<AnimState, string>): boolean {
  const required: AnimState[] = [
    "idle",
    "walk",
    "run",
    "talk",
    "interact",
    "attack",
    "cast",
    "block",
    "hit",
    "death",
    "victory",
  ]
  return required.every((state) => typeof map[state] === "string" && map[state].length > 0)
}
