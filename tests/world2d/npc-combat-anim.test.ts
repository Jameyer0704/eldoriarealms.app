import { describe, expect, it } from "vitest"
import {
  NpcCombatAnimRegistry,
  createNpcCombatAnimState,
  displayedNpcAnim,
  parseNpcCombatAnimEvent,
  reduceNpcCombatAnim,
  type NpcCombatAnimSpriteLike,
} from "@/lib/world2d/models/characters/npc-combat-anim"
import { characterAnimKey, characterTextureKey } from "@/lib/world2d/models/characters/anims"
import { planCharacterLoads } from "@/lib/world2d/models/characters/load-plan"

const KAEL = "kael-thornmantle"

function fakeSprite() {
  const played: string[] = []
  const listeners = new Set<(animation?: { key?: string }) => void>()
  const sprite: NpcCombatAnimSpriteLike & {
    played: string[]
    complete: (key?: string) => void
    listenerCount: () => number
  } = {
    played,
    anims: {
      play(key: string) {
        played.push(key)
      },
    },
    on(_event, fn) {
      listeners.add(fn)
    },
    off(_event, fn) {
      listeners.delete(fn)
    },
    complete(key?: string) {
      for (const fn of [...listeners]) fn(key ? { key } : undefined)
    },
    listenerCount: () => listeners.size,
  }
  return sprite
}

function registryWith(missing: string[] = []) {
  const missingSet = new Set(missing)
  return new NpcCombatAnimRegistry({
    hasTexture: (key) => !missingSet.has(key),
    hasAnim: (key) => !missingSet.has(key),
  })
}

describe("Kael combat sheets are part of the authored load plan", () => {
  it("queues the v3e attack, hurt and death sheets under the combat texture keys", () => {
    const loads = planCharacterLoads([KAEL])
    for (const anim of ["attack", "hurt", "death"] as const) {
      const entry = loads.find((item) => item.key === characterTextureKey(KAEL, anim))
      expect(entry?.url).toBe(`/game/sprites/characters/${KAEL}/${anim}-v3e.png`)
    }
  })
})

describe("NPC combat animation state transitions", () => {
  it("plays attack, then returns to locomotion on completion", () => {
    let s = createNpcCombatAnimState(KAEL, "left")
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "attack", sheetAvailable: true })
    expect(displayedNpcAnim(s)).toBe("attack")
    s = reduceNpcCombatAnim(s, { type: "complete", anim: "attack", generation: s.generation })
    expect(displayedNpcAnim(s)).toBe("idle")
  })

  it("hurt interrupts attack; attack does not interrupt hurt; death is terminal", () => {
    let s = createNpcCombatAnimState(KAEL)
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "attack", sheetAvailable: true })
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "hurt", sheetAvailable: true })
    expect(s.phase).toBe("hurt")
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "attack", sheetAvailable: true })
    expect(s.phase).toBe("hurt")
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "death", sheetAvailable: true })
    expect(s.phase).toBe("death")
    s = reduceNpcCombatAnim(s, { type: "complete", anim: "death", generation: s.generation })
    s = reduceNpcCombatAnim(s, { type: "motion", moving: true, facing: "up" })
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "attack", sheetAvailable: true })
    expect(displayedNpcAnim(s)).toBe("death")
  })

  it("motion during attack is remembered and restored after completion", () => {
    let s = createNpcCombatAnimState(KAEL, "down")
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "attack", sheetAvailable: true })
    s = reduceNpcCombatAnim(s, { type: "motion", moving: true, facing: "right" })
    expect(s.phase).toBe("attack")
    expect(s.facing).toBe("down")
    s = reduceNpcCombatAnim(s, { type: "complete", anim: "attack", generation: s.generation })
    expect(displayedNpcAnim(s)).toBe("walk")
  })

  it("ignores a stale completion from before a remount", () => {
    let s = createNpcCombatAnimState(KAEL)
    const staleGeneration = s.generation
    s = reduceNpcCombatAnim(s, { type: "remount" })
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "hurt", sheetAvailable: true })
    s = reduceNpcCombatAnim(s, { type: "complete", anim: "hurt", generation: staleGeneration })
    expect(s.phase).toBe("hurt")
  })

  it("reload/remount resets death and combat poses back to idle", () => {
    let s = createNpcCombatAnimState(KAEL, "up")
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "death", sheetAvailable: true })
    s = reduceNpcCombatAnim(s, { type: "remount" })
    expect(s.phase).toBe("locomotion")
    expect(displayedNpcAnim(s)).toBe("idle")
    expect(s.facing).toBe("up")
    expect(s.generation).toBe(1)
  })

  it("missing sheet falls back to locomotion and records the fallback", () => {
    let s = createNpcCombatAnimState(KAEL)
    s = reduceNpcCombatAnim(s, { type: "combat", hook: "death", sheetAvailable: false })
    expect(s.phase).toBe("locomotion")
    expect(s.fallback).toEqual({ requested: "death", reason: "missing-sheet" })
  })

  it("parses only well-formed combat anim events", () => {
    expect(parseNpcCombatAnimEvent({ npcId: "kael_rivervale", hook: "hurt" })).toEqual({
      npcId: "kael_rivervale",
      hook: "hurt",
    })
    expect(parseNpcCombatAnimEvent({ npcId: KAEL, hook: "dance" })).toBeNull()
    expect(parseNpcCombatAnimEvent({ hook: "attack" })).toBeNull()
    expect(parseNpcCombatAnimEvent(null)).toBeNull()
  })
})

describe("NPC combat animation registry on sprites", () => {
  it("plays Kael attack/hurt/death keys on the matching events and returns to idle", () => {
    const registry = registryWith()
    const sprite = fakeSprite()
    expect(registry.attach("kael_rivervale", sprite, "right")).toBe(true)
    registry.motion(KAEL, false, "right")

    expect(registry.trigger(KAEL, "attack")).toEqual({ played: "attack", fallback: false })
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "attack", "right"))
    expect(registry.isLocked(KAEL)).toBe(true)
    // Locomotion sync must not overwrite the attack pose.
    registry.motion(KAEL, false, "right")
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "attack", "right"))
    sprite.complete(characterAnimKey(KAEL, "attack", "right"))
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "idle", "right"))
    expect(registry.isLocked(KAEL)).toBe(false)

    registry.trigger(KAEL, "hurt")
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "hurt", "right"))
    sprite.complete(characterAnimKey(KAEL, "hurt", "right"))
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "idle", "right"))

    registry.trigger(KAEL, "death")
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "death", "right"))
    sprite.complete(characterAnimKey(KAEL, "death", "right"))
    registry.motion(KAEL, true, "left")
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "death", "right"))
  })

  it("ignores completion events from a different animation", () => {
    const registry = registryWith()
    const sprite = fakeSprite()
    registry.attach(KAEL, sprite, "down")
    registry.trigger(KAEL, "attack")
    sprite.complete(characterAnimKey(KAEL, "idle", "down"))
    expect(registry.state(KAEL)?.phase).toBe("attack")
  })

  it("reload/remount: a new registry starts idle, and remount() clears a death pose", () => {
    const first = registryWith()
    const sprite = fakeSprite()
    first.attach(KAEL, sprite, "down")
    first.trigger(KAEL, "death")
    first.clear()
    expect(sprite.listenerCount()).toBe(0)

    const reloaded = registryWith()
    const fresh = fakeSprite()
    reloaded.attach(KAEL, fresh, "down")
    expect(reloaded.state(KAEL)?.phase).toBe("locomotion")
    expect(reloaded.isLocked(KAEL)).toBe(false)

    reloaded.trigger(KAEL, "death")
    const remounted = fakeSprite()
    expect(reloaded.remount(KAEL, remounted, "down")).toBe(true)
    expect(reloaded.state(KAEL)?.phase).toBe("locomotion")
    expect(remounted.played.at(-1)).toBe(characterAnimKey(KAEL, "idle", "down"))
    expect(fresh.listenerCount()).toBe(0)
  })

  it("missing attack sheet falls back to idle instead of a broken texture", () => {
    const registry = registryWith([characterTextureKey(KAEL, "attack")])
    const sprite = fakeSprite()
    registry.attach(KAEL, sprite, "down")
    registry.motion(KAEL, false, "down")
    expect(registry.trigger(KAEL, "attack")).toEqual({ played: "idle", fallback: true })
    expect(sprite.played.at(-1)).toBe(characterAnimKey(KAEL, "idle", "down"))
    expect(registry.isLocked(KAEL)).toBe(false)
    // Other sheets still work.
    expect(registry.trigger(KAEL, "hurt")).toEqual({ played: "hurt", fallback: false })
  })

  it("missing animation key (sheet failed to register) also falls back", () => {
    const registry = registryWith([characterAnimKey(KAEL, "death", "down")])
    const sprite = fakeSprite()
    registry.attach(KAEL, sprite, "down")
    expect(registry.trigger(KAEL, "death")?.fallback).toBe(true)
    expect(registry.state(KAEL)?.phase).toBe("locomotion")
  })

  it("does not attach NPCs without authored world sheets", () => {
    const registry = registryWith()
    expect(registry.attach("gran-hesk", fakeSprite())).toBe(false)
    expect(registry.trigger("gran-hesk", "attack")).toBeNull()
  })
})
