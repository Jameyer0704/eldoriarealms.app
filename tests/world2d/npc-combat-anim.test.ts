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

// --- Runtime integration: these exercise the real NPC runtime and the texture
// availability check the scene passes in, which the state-machine tests missed.

import { spawnNpcs } from "@/lib/world2d/npc/index"
import {
  characterSheetPixelSize,
  isCharacterSheetTextureUsable,
} from "@/lib/world2d/models/characters/npc-combat-anim"

type PlayedSprite = NpcCombatAnimSpriteLike & {
  played: string[]
  complete: (key?: string) => void
  texture: { key: string }
  anim: string | null
  x: number
  y: number
  scene: { anims: { exists: (key: string) => boolean } }
  setTexture: (key: string) => unknown
  setPosition: (x: number, y: number) => unknown
  setDepth: (d: number) => unknown
}

function runtimeSprite(): PlayedSprite {
  const base = fakeSprite()
  const sprite = base as unknown as PlayedSprite
  sprite.texture = { key: `${KAEL}-idle` }
  sprite.anim = null
  sprite.x = 0
  sprite.y = 0
  sprite.scene = { anims: { exists: () => true } }
  sprite.anims = {
    play(key: string) {
      base.played.push(key)
      sprite.anim = key
      sprite.texture = { key: key.replace(/-(down|up|left|right)$/, "") }
      return sprite
    },
  }
  sprite.setTexture = (key: string) => {
    sprite.texture = { key }
    return sprite
  }
  sprite.setPosition = (x: number, y: number) => {
    sprite.x = x
    sprite.y = y
    return sprite
  }
  sprite.setDepth = () => sprite
  return sprite
}

function rivervaleHost(sprite: PlayedSprite, registry: NpcCombatAnimRegistry) {
  const npcActors = new Map([
    [KAEL, { snapshot: { npcId: KAEL, x: 1120, y: 544 }, sprite }],
  ])
  const scene = {
    npcActors,
    textures: { exists: () => true },
    anims: { exists: () => true, create: () => undefined },
    npcCombatAnimLocked: (npcId: string) => registry.isLocked(npcId),
  }
  const map = {
    tilewidth: 32,
    width: 64,
    height: 40,
    layers: [{ name: "collision", width: 64, height: 40, data: Array(64 * 40).fill(0) }],
  }
  const objects = [
    {
      type: "npc",
      x: 1120,
      y: 544,
      properties: [
        { name: "npc_id", value: KAEL },
        { name: "behavior", value: "idle" },
      ],
    },
  ]
  return { scene, map, objects }
}

function fullRegistry() {
  return new NpcCombatAnimRegistry({ hasTexture: () => true, hasAnim: () => true })
}

describe("Kael combat playback through the NPC runtime", () => {
  for (const hook of ["attack", "hurt"] as const) {
    it(`${hook} stays on the combat sheet across runtime updates and returns to locomotion on completion`, () => {
      const registry = fullRegistry()
      const sprite = runtimeSprite()
      registry.attach(KAEL, sprite, "down")
      const { scene, map, objects } = rivervaleHost(sprite, registry)
      const handle = spawnNpcs(scene as never, map, objects)
      expect(handle.actors.map((a) => a.npcId)).toContain(KAEL)

      registry.trigger(KAEL, hook)
      const combatKey = characterAnimKey(KAEL, hook, "down")
      expect(sprite.anim).toBe(combatKey)

      for (let i = 0; i < 5; i++) {
        handle.update(16, { x: 1100, y: 544 })
        registry.motion(KAEL, false, "down")
      }
      expect(sprite.anim).toBe(combatKey)
      expect(sprite.texture.key).toBe(characterTextureKey(KAEL, hook))
      expect(registry.state(KAEL)?.phase).toBe(hook)

      sprite.complete(combatKey)
      expect(registry.state(KAEL)?.phase).toBe("locomotion")
      expect(sprite.anim).toBe(characterAnimKey(KAEL, "idle", "down"))

      handle.update(16, { x: 1100, y: 544 })
      expect(sprite.texture.key.startsWith("npc-kael-thornmantle") || sprite.texture.key.startsWith(KAEL)).toBe(true)
      expect(registry.isLocked(KAEL)).toBe(false)
    })
  }

  it("death shows the death sheet and holds it across runtime updates", () => {
    const registry = fullRegistry()
    const sprite = runtimeSprite()
    registry.attach(KAEL, sprite, "left")
    const { scene, map, objects } = rivervaleHost(sprite, registry)
    const handle = spawnNpcs(scene as never, map, objects)

    registry.trigger(KAEL, "death")
    const deathKey = characterAnimKey(KAEL, "death", "left")
    expect(sprite.anim).toBe(deathKey)
    for (let i = 0; i < 10; i++) handle.update(16, { x: 1100, y: 544 })
    sprite.complete(deathKey)
    for (let i = 0; i < 10; i++) handle.update(16, { x: 1100, y: 544 })
    expect(sprite.anim).toBe(deathKey)
    expect(sprite.texture.key).toBe(characterTextureKey(KAEL, "death"))
    expect(registry.state(KAEL)?.phase).toBe("death")
  })

  it("runtime still drives npc locomotion while no combat pose is active", () => {
    const registry = fullRegistry()
    const sprite = runtimeSprite()
    registry.attach(KAEL, sprite, "down")
    const { scene, map, objects } = rivervaleHost(sprite, registry)
    const handle = spawnNpcs(scene as never, map, objects)
    sprite.played.length = 0
    handle.update(16, { x: 1100, y: 544 })
    expect(sprite.played.some((k) => k.startsWith("npc-kael-thornmantle"))).toBe(true)
  })
})

describe("missing combat sheets are detected despite placeholder textures", () => {
  const placeholder = { key: `${KAEL}-attack`, frameTotal: 1, source: [{ width: 64, height: 96 }] }
  const real = { key: `${KAEL}-attack`, frameTotal: 16, source: [{ width: 256, height: 384 }] }

  it("rejects a 64x96 placeholder installed under a failed sheet key", () => {
    const textures = { exists: () => true, get: () => placeholder }
    expect(
      isCharacterSheetTextureUsable(textures, `${KAEL}-attack`, undefined, characterSheetPixelSize(KAEL, "attack")),
    ).toBe(false)
  })

  it("rejects keys recorded by loaderror and the __MISSING texture", () => {
    expect(
      isCharacterSheetTextureUsable({ exists: () => true, get: () => real }, `${KAEL}-attack`, new Set([`${KAEL}-attack`])),
    ).toBe(false)
    expect(
      isCharacterSheetTextureUsable({ exists: () => true, get: () => ({ key: "__MISSING" }) }, `${KAEL}-hurt`),
    ).toBe(false)
    expect(isCharacterSheetTextureUsable({ exists: () => false }, `${KAEL}-death`)).toBe(false)
  })

  it("accepts a real loaded sheet", () => {
    const textures = { exists: () => true, get: () => real }
    expect(
      isCharacterSheetTextureUsable(textures, `${KAEL}-attack`, new Set(), characterSheetPixelSize(KAEL, "attack")),
    ).toBe(true)
    expect(characterSheetPixelSize(KAEL, "hurt")).toEqual({ width: 128, height: 384 })
  })

  it("registry falls back to locomotion when the combat sheet is a placeholder", () => {
    const failed = new Set<string>()
    const textures = {
      exists: () => true,
      get: (key: string) =>
        key.endsWith("-attack") || key.endsWith("-hurt") || key.endsWith("-death")
          ? { ...placeholder, key }
          : { ...real, key },
    }
    const registry = new NpcCombatAnimRegistry({
      hasTexture: (key) => {
        const m = /^(.*)-(idle|walk|attack|hurt|death)$/.exec(key)
        return isCharacterSheetTextureUsable(
          textures,
          key,
          failed,
          m ? characterSheetPixelSize(m[1], m[2] as "attack") : undefined,
        )
      },
      hasAnim: () => true,
    })
    const sprite = runtimeSprite()
    registry.attach(KAEL, sprite, "down")
    for (const hook of ["attack", "hurt", "death"] as const) {
      const result = registry.trigger(KAEL, hook)
      expect(result?.fallback).toBe(true)
      expect(registry.state(KAEL)?.phase).toBe("locomotion")
      expect(registry.state(KAEL)?.fallback).toEqual({ requested: hook, reason: "missing-sheet" })
      expect(sprite.texture.key).toBe(characterTextureKey(KAEL, "idle"))
    }
  })
})
