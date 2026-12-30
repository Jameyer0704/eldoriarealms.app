/**
 * NPC combat animation state (attack / hurt / death) for authored world2d characters.
 *
 * Visual only: this module never decides combat outcomes. Combat rules stay with
 * the Codex combat stream, which can raise WORLD2D_NPC_COMBAT_ANIM_EVENT.
 * Engine-agnostic apart from structural sprite/scene types, so it is unit-testable.
 */
import type { WalkDirection } from "@/lib/world2d/constants"
import {
  characterAnimKey,
  characterTextureKey,
  world2dSheetGrid,
} from "@/lib/world2d/models/characters/anims"
import type { CharacterAnimName } from "@/lib/world2d/models/characters/types"
import { authoredWorldCharacter } from "@/lib/world2d/models/characters/world-visual"
import { resolveCharacterId } from "@/lib/world2d/models/characters/registry"
import type { CharacterCombatHook } from "@/lib/world2d/models/characters/types"

/** Window CustomEvent a combat/quest stream can dispatch: detail { npcId, hook }. */
export const WORLD2D_NPC_COMBAT_ANIM_EVENT = "eldoria-world2d-npc-combat-anim"

export type NpcCombatAnimPhase = "locomotion" | "attack" | "hurt" | "death"

export type NpcCombatAnimState = {
  characterId: string
  phase: NpcCombatAnimPhase
  facing: WalkDirection
  locomotion: "idle" | "walk"
  /** Set when the last requested combat sheet was missing and idle/walk was shown instead. */
  fallback: null | { requested: CharacterCombatHook; reason: "missing-sheet" }
  /** Bumped on every remount/reload so stale completion callbacks are ignored. */
  generation: number
}

export type NpcCombatAnimInput =
  | { type: "motion"; moving: boolean; facing: WalkDirection }
  | { type: "combat"; hook: CharacterCombatHook; sheetAvailable: boolean }
  | { type: "complete"; anim: CharacterCombatHook; generation: number }
  | { type: "remount"; facing?: WalkDirection }

export function createNpcCombatAnimState(
  characterId: string,
  facing: WalkDirection = "down",
): NpcCombatAnimState {
  return {
    characterId,
    phase: "locomotion",
    facing,
    locomotion: "idle",
    fallback: null,
    generation: 0,
  }
}

export function isNpcCombatAnimLocked(state: NpcCombatAnimState): boolean {
  return state.phase !== "locomotion"
}

export function displayedNpcAnim(state: NpcCombatAnimState): "idle" | "walk" | CharacterCombatHook {
  return state.phase === "locomotion" ? state.locomotion : state.phase
}

export function reduceNpcCombatAnim(
  state: NpcCombatAnimState,
  input: NpcCombatAnimInput,
): NpcCombatAnimState {
  switch (input.type) {
    case "remount":
      // A fresh scene/actor never resumes a half-played or finished combat pose.
      return {
        ...createNpcCombatAnimState(state.characterId, input.facing ?? state.facing),
        generation: state.generation + 1,
      }
    case "motion": {
      const locomotion = input.moving ? "walk" : "idle"
      if (state.phase === "death") return state
      // Remember locomotion so attack/hurt return to the right pose, but keep facing
      // stable while a one-shot combat animation plays.
      if (state.phase !== "locomotion") return { ...state, locomotion }
      return { ...state, locomotion, facing: input.facing }
    }
    case "combat": {
      if (state.phase === "death") return state
      if (!input.sheetAvailable) {
        // Missing sheet: never play a broken texture. Drop back to locomotion,
        // unless the character is mid attack/hurt, which is left to finish.
        if (state.phase !== "locomotion") return state
        return { ...state, fallback: { requested: input.hook, reason: "missing-sheet" } }
      }
      if (input.hook === "hurt" && state.phase === "hurt") return state
      if (input.hook === "attack" && state.phase !== "locomotion") return state
      return { ...state, phase: input.hook, fallback: null }
    }
    case "complete": {
      if (input.generation !== state.generation) return state
      if (state.phase === "death") return state
      if (state.phase !== input.anim) return state
      return { ...state, phase: "locomotion" }
    }
  }
}

export type CharacterTextureProbe = {
  key?: string
  frameTotal?: number
  source?: Array<{ width?: number; height?: number } | null> | null
  getSourceImage?: () => unknown
}

export type CharacterTextureManagerProbe = {
  exists: (key: string) => boolean
  get?: (key: string) => CharacterTextureProbe | null | undefined
}

/**
 * True only when `key` is a real, loaded character sheet.
 *
 * `textures.exists` alone is not enough: after a 404 the scene installs a 64x96
 * checker placeholder under the same key, and Phaser's `get` returns the
 * `__MISSING` texture for unknown keys. A sheet recorded by the loader's
 * `loaderror` event (and not later completed) is also rejected.
 */
export function isCharacterSheetTextureUsable(
  textures: CharacterTextureManagerProbe,
  key: string,
  failedKeys?: ReadonlySet<string>,
  minSize?: { width: number; height: number },
): boolean {
  if (!key || key === "__MISSING") return false
  if (failedKeys?.has(key)) return false
  if (!textures.exists(key)) return false
  if (!textures.get) return true
  const texture = textures.get(key)
  if (!texture || texture.key === "__MISSING") return false
  if (minSize) {
    const image = texture.getSourceImage?.() as { width?: number; height?: number } | undefined
    const source = texture.source?.[0] ?? undefined
    const width = Number(image?.width ?? source?.width) || 0
    const height = Number(image?.height ?? source?.height) || 0
    if (width > 0 && height > 0 && (width < minSize.width || height < minSize.height)) {
      return false
    }
  }
  return true
}

/** Expected pixel size of an authored character sheet. */
export function characterSheetPixelSize(
  characterId: string,
  anim: CharacterAnimName,
): { width: number; height: number } {
  const sheet = world2dSheetGrid(characterId, anim)
  return { width: sheet.cols * sheet.frameW, height: sheet.rows * sheet.frameH }
}

export type NpcCombatAnimSpriteLike = {
  anims?: {
    play: (key: string, ignoreIfPlaying?: boolean) => unknown
    currentAnim?: { key?: string } | null
  }
  on?: (event: string, fn: (animation?: { key?: string }) => void) => unknown
  off?: (event: string, fn: (animation?: { key?: string }) => void) => unknown
}

export type NpcCombatAnimAvailability = {
  hasTexture: (textureKey: string) => boolean
  hasAnim: (animKey: string) => boolean
}

type Binding = {
  sprite: NpcCombatAnimSpriteLike
  state: NpcCombatAnimState
  onComplete: (animation?: { key?: string }) => void
}

export type NpcCombatAnimPlayResult = {
  played: "idle" | "walk" | CharacterCombatHook
  fallback: boolean
}

/**
 * Per-scene registry of authored NPC combat animation states.
 * One instance per scene; dropping it on shutdown/remount resets every pose.
 */
export class NpcCombatAnimRegistry {
  private bindings = new Map<string, Binding>()

  constructor(private readonly available: NpcCombatAnimAvailability) {}

  private key(npcId: string): string | null {
    const model = authoredWorldCharacter(npcId)
    return model ? model.id : null
  }

  attach(npcId: string, sprite: NpcCombatAnimSpriteLike, facing: WalkDirection = "down"): boolean {
    const id = this.key(npcId)
    if (!id) return false
    this.detach(id)
    const binding: Binding = {
      sprite,
      state: createNpcCombatAnimState(id, facing),
      onComplete: (animation) => this.handleComplete(id, animation?.key),
    }
    sprite.on?.("animationcomplete", binding.onComplete)
    this.bindings.set(id, binding)
    return true
  }

  detach(npcId: string): void {
    const id = resolveCharacterId(npcId) ?? npcId
    const binding = this.bindings.get(id)
    if (!binding) return
    binding.sprite.off?.("animationcomplete", binding.onComplete)
    this.bindings.delete(id)
  }

  clear(): void {
    for (const id of [...this.bindings.keys()]) this.detach(id)
  }

  state(npcId: string): NpcCombatAnimState | null {
    const id = resolveCharacterId(npcId) ?? npcId
    return this.bindings.get(id)?.state ?? null
  }

  /** True while attack/hurt/death owns the sprite, so locomotion must not overwrite it. */
  isLocked(npcId: string): boolean {
    const state = this.state(npcId)
    return state ? isNpcCombatAnimLocked(state) : false
  }

  private sheetAvailable(id: string, hook: CharacterCombatHook, facing: WalkDirection): boolean {
    return (
      this.available.hasTexture(characterTextureKey(id, hook)) &&
      this.available.hasAnim(characterAnimKey(id, hook, facing))
    )
  }

  private playDisplayed(binding: Binding): void {
    const anim = displayedNpcAnim(binding.state)
    const key = characterAnimKey(binding.state.characterId, anim, binding.state.facing)
    if (!this.available.hasAnim(key)) return
    binding.sprite.anims?.play(key, true)
  }

  /** Called by the runtime wherever it would play idle/walk for this NPC. */
  motion(npcId: string, moving: boolean, facing: WalkDirection): boolean {
    const id = this.key(npcId)
    const binding = id ? this.bindings.get(id) : undefined
    if (!binding) return false
    const before = binding.state
    binding.state = reduceNpcCombatAnim(before, { type: "motion", moving, facing })
    if (binding.state.phase !== "locomotion") return true
    if (
      before.phase !== "locomotion" ||
      before.locomotion !== binding.state.locomotion ||
      before.facing !== binding.state.facing
    ) {
      this.playDisplayed(binding)
    }
    return true
  }

  trigger(npcId: string, hook: CharacterCombatHook): NpcCombatAnimPlayResult | null {
    const id = this.key(npcId)
    const binding = id ? this.bindings.get(id) : undefined
    if (!id || !binding) return null
    const sheetAvailable = this.sheetAvailable(id, hook, binding.state.facing)
    binding.state = reduceNpcCombatAnim(binding.state, { type: "combat", hook, sheetAvailable })
    const fallback = binding.state.fallback?.requested === hook && !sheetAvailable
    if (binding.state.phase === hook || fallback) this.playDisplayed(binding)
    return { played: displayedNpcAnim(binding.state), fallback }
  }

  private handleComplete(id: string, animKey: string | undefined): void {
    const binding = this.bindings.get(id)
    if (!binding || binding.state.phase === "locomotion" || binding.state.phase === "death") return
    const phase = binding.state.phase
    if (animKey && animKey !== characterAnimKey(id, phase, binding.state.facing)) return
    binding.state = reduceNpcCombatAnim(binding.state, {
      type: "complete",
      anim: phase,
      generation: binding.state.generation,
    })
    this.playDisplayed(binding)
  }

  /** Scene reload / actor remount: reset to idle and rebind to the new sprite if given. */
  remount(npcId: string, sprite?: NpcCombatAnimSpriteLike, facing?: WalkDirection): boolean {
    const id = this.key(npcId)
    const binding = id ? this.bindings.get(id) : undefined
    if (!id || !binding) return false
    if (sprite && sprite !== binding.sprite) {
      binding.sprite.off?.("animationcomplete", binding.onComplete)
      binding.sprite = sprite
      sprite.on?.("animationcomplete", binding.onComplete)
    }
    binding.state = reduceNpcCombatAnim(binding.state, { type: "remount", facing })
    this.playDisplayed(binding)
    return true
  }
}

export function parseNpcCombatAnimEvent(
  detail: unknown,
): { npcId: string; hook: CharacterCombatHook } | null {
  if (!detail || typeof detail !== "object") return null
  const { npcId, hook } = detail as { npcId?: unknown; hook?: unknown }
  if (typeof npcId !== "string" || !npcId.trim()) return null
  if (hook !== "attack" && hook !== "hurt" && hook !== "death") return null
  return { npcId, hook }
}
