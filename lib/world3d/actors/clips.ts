import type { AnimState } from "@/lib/world3d/types"

export type RigFamily = "humanoid" | "skeleton"

export const ANIM_STATES: readonly AnimState[] = [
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
] as const

export const LOOPING_STATES: ReadonlySet<AnimState> = new Set([
  "idle",
  "walk",
  "run",
  "talk",
  "block",
])

export const CROSSFADE_SECONDS = 0.18

export const HUMANOID_CLIP_MAP: Record<AnimState, string> = {
  idle: "Idle_Loop",
  walk: "Walk_Loop",
  run: "Jog_Fwd_Loop",
  talk: "Idle_Talking_Loop",
  interact: "Interact",
  attack: "Sword_Attack",
  cast: "Spell_Simple_Shoot",
  block: "Sword_Block",
  hit: "Hit_Chest",
  death: "Death01",
  victory: "Dance_Loop",
}

export const SKELETON_CLIP_MAP: Record<AnimState, string> = {
  idle: "Zombie_Idle_Loop",
  walk: "Zombie_Walk_Fwd_Loop",
  run: "Zombie_Walk_Fwd_Loop",
  talk: "Zombie_Scratch",
  interact: "Interact",
  attack: "Zombie_Scratch",
  cast: "Spell_Simple_Shoot",
  block: "Sword_Block",
  hit: "Hit_Chest",
  death: "Death01",
  victory: "Dance_Loop",
}

export const IDLE_VARIANTS_HUMANOID = ["Idle_Loop", "Idle_FoldArms_Loop", "Idle_Lantern_Loop"] as const
export const IDLE_VARIANTS_SKELETON = ["Zombie_Idle_Loop", "Idle_FoldArms_Loop"] as const

export const TALK_GESTURES_HUMANOID = ["Idle_Talking_Loop", "Yes", "Interact"] as const
export const TALK_GESTURES_SKELETON = ["Zombie_Scratch", "Interact"] as const

export const HUMANOID_ANIM_URLS = ["/models/characters/anim/universal.glb"] as const

export const SKELETON_ANIM_URLS = HUMANOID_ANIM_URLS

export function clipMapFor(family: RigFamily): Record<AnimState, string> {
  return family === "skeleton" ? SKELETON_CLIP_MAP : HUMANOID_CLIP_MAP
}

export function idleVariantsFor(family: RigFamily): readonly string[] {
  return family === "skeleton" ? IDLE_VARIANTS_SKELETON : IDLE_VARIANTS_HUMANOID
}

export function talkGesturesFor(family: RigFamily): readonly string[] {
  return family === "skeleton" ? TALK_GESTURES_SKELETON : TALK_GESTURES_HUMANOID
}

export function animUrlsFor(family: RigFamily): readonly string[] {
  return family === "skeleton" ? SKELETON_ANIM_URLS : HUMANOID_ANIM_URLS
}

export function isLoopingState(state: AnimState): boolean {
  return LOOPING_STATES.has(state)
}

export function fallbackStateAfter(state: AnimState): AnimState {
  if (state === "death") return "death"
  return "idle"
}

export function clipForAttack(family: RigFamily, attackStyle?: string): string {
  if (family === "skeleton") return SKELETON_CLIP_MAP.attack
  switch (attackStyle) {
    case "bow":
      return "OverhandThrow"
    case "magic":
      return "Spell_Simple_Shoot"
    case "dual":
      return "Sword_Regular_Combo"
    case "twohand":
      return "Sword_Heavy_Combo"
    case "unarmed":
      return "Punch_Cross"
    default:
      return HUMANOID_CLIP_MAP.attack
  }
}
