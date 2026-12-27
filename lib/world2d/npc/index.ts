/**
 * Stable NPC public API.
 * Game logic is engine-agnostic. Phaser preload/anims stay in `phaser-adapter`.
 * Host code may keep importing from this barrel.
 */
export type { NpcTalkContext } from "@/lib/world2d/npc/context"
export { buildNpcTalkContext } from "@/lib/world2d/npc/context"
export { parseNpcSpawns } from "@/lib/world2d/npc/parse"
export { nearestInRange } from "@/lib/world2d/npc/proximity"
export { stepNpcBehavior, createNpcBehaviorState } from "@/lib/world2d/npc/behavior"
export { collisionGridFromMap } from "@/lib/world2d/npc/tiled"
export {
  RIVERVALE_SLICE_NPC_IDS,
  barkLineForNpc,
  resolveNpcSchedule,
  type NpcScheduleSlot,
} from "@/lib/world2d/npc/schedule"
export { beginNpcTalk, commitNpcTalk, type NpcTalkPayload } from "@/lib/world2d/npc/talk"
export {
  spawnNpcs,
  npcContextForActor,
  type NpcActor,
  type SpawnNpcsHandle,
} from "@/lib/world2d/npc/runtime"
export { createNpcAnimations, queueNpcSpriteLoads } from "@/lib/world2d/npc/phaser-adapter"
