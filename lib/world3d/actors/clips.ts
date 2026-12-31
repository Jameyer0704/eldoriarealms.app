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
  idle: "Idle_A",
  walk: "Walking_A",
  run: "Running_A",
  talk: "Waving",
  interact: "Interact",
  attack: "Melee_1H_Attack_Slice_Diagonal",
  cast: "Ranged_Magic_Spellcasting",
  block: "Melee_Blocking",
  hit: "Hit_A",
  death: "Death_A",
  victory: "Cheering",
}

export const SKELETON_CLIP_MAP: Record<AnimState, string> = {
  idle: "Skeletons_Idle",
  walk: "Skeletons_Walking",
  run: "Running_A",
  talk: "Skeletons_Taunt",
  interact: "Interact",
  attack: "Melee_1H_Attack_Chop",
  cast: "Ranged_Magic_Spellcasting",
  block: "Melee_Blocking",
  hit: "Hit_A",
  death: "Skeletons_Death",
  victory: "Cheering",
}

export const IDLE_VARIANTS_HUMANOID = ["Idle_A", "Idle_B"] as const
export const IDLE_VARIANTS_SKELETON = ["Skeletons_Idle", "Idle_B"] as const

export const TALK_GESTURES_HUMANOID = ["Waving", "Interact", "Use_Item"] as const
export const TALK_GESTURES_SKELETON = ["Skeletons_Taunt", "Interact"] as const

export const HUMANOID_ANIM_URLS = [
  "/models/characters/anim/general.glb",
  "/models/characters/anim/movement.glb",
  "/models/characters/anim/combat-melee.glb",
  "/models/characters/anim/combat-ranged.glb",
  "/models/characters/anim/simulation.glb",
] as const

export const SKELETON_ANIM_URLS = [
  ...HUMANOID_ANIM_URLS,
  "/models/characters/anim/skeleton.glb",
] as const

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
      return "Ranged_Bow_Release"
    case "magic":
      return "Ranged_Magic_Shoot"
    case "dual":
      return "Melee_Dualwield_Attack_Slice"
    case "twohand":
      return "Melee_2H_Attack_Slice"
    case "unarmed":
      return "Melee_Unarmed_Attack_Punch_A"
    default:
      return HUMANOID_CLIP_MAP.attack
  }
}
