import { describe, expect, it } from "vitest"
import { resolveArrival, beginApproach, hasArrived } from "@/lib/world3d/core/arrival"
import { cameraWorldPosition, createCameraRigState, framePlayCameraTarget, playCameraDistance, PLAY_CAMERA_ELEVATION, stepCameraFollow } from "@/lib/world3d/core/camera"
import { axesFromJoystick, axesFromKeys, cameraRelativeMove, joystickVisible } from "@/lib/world3d/core/input"
import { groundSheen, lightingPreset } from "@/lib/world3d/core/lighting"
import { createMover, setPath, stepAlongPath } from "@/lib/world3d/core/movement"
import {
  approachPoint,
  interactTargetFromHit,
  isAtmosphereObject,
  nearestActorByScreen,
  nearestInteractable,
} from "@/lib/world3d/core/picking"
import { resolveQualitySetting, stepAutoQuality } from "@/lib/world3d/core/quality"
import { normalizeActorMaterials } from "@/lib/world3d/core/actor-materials"
import { Group, Mesh, MeshStandardMaterial, BoxGeometry } from "three"
import { HARBOR_GREYBOX_ACTORS, HARBOR_GREYBOX_LEVEL } from "@/app/dev/world/harbor-greybox"

describe("world3d lighting", () => {
  it("turns lanterns on at dusk and night and raises wetness in rain", () => {
    const dusk = lightingPreset("dusk", "clear")
    const night = lightingPreset("night", "clear")
    const rain = lightingPreset("dusk", "rain")
    const day = lightingPreset("day", "clear")
    expect(dusk.lanternsOn).toBe(true)
    expect(night.lanternsOn).toBe(true)
    expect(day.lanternsOn).toBe(false)
    expect(rain.rain).toBe(true)
    expect(rain.wetness).toBeGreaterThan(0.5)
    expect(groundSheen(rain.wetness).roughness).toBeLessThan(groundSheen(0).roughness)
    expect(lightingPreset("night", "fog").fogDensity).toBeGreaterThan(night.fogDensity)
    expect(night.lanternIntensity).toBeGreaterThan(dusk.lanternIntensity)
    expect(night.skyTop).not.toBe(dusk.skyTop)
    expect(night.ambientIntensity).toBeLessThan(dusk.ambientIntensity)
    expect(night.fillIntensity).toBeGreaterThan(day.fillIntensity)
    expect(night.characterLight).toBeGreaterThan(dusk.characterLight)
    expect(lightingPreset("dusk", "fog").skyHorizon).not.toBe(dusk.skyHorizon)
  })
})

describe("world3d quality", () => {
  it("starts phones on medium and downgrades after sustained low fps", () => {
    expect(resolveQualitySetting("auto", 390)).toBe("medium")
    expect(resolveQualitySetting("auto", 1280)).toBe("high")
    expect(resolveQualitySetting("low", 1280)).toBe("low")
    let state: { tier: "low" | "medium" | "high"; lowFpsSeconds: number; highFpsSeconds: number } = {
      tier: "high",
      lowFpsSeconds: 0,
      highFpsSeconds: 0,
    }
    for (let i = 0; i < 20; i++) state = stepAutoQuality(state, 30, 0.1)
    expect(state.tier).toBe("medium")
    state = { tier: "high", lowFpsSeconds: 0, highFpsSeconds: 0 }
    for (let i = 0; i < 5; i++) state = stepAutoQuality(state, 12, 0.2)
    expect(state.tier).toBe("medium")
  })
})

describe("world3d camera", () => {
  it("follows the player with damping and stays above the target", () => {
    const start = createCameraRigState([0, 0, 0])
    const stepped = stepCameraFollow(start, [4, 0, 2], 0.16)
    expect(stepped.target[0]).toBeGreaterThan(0)
    expect(stepped.target[0]).toBeLessThan(4)
    const pos = cameraWorldPosition(stepped)
    expect(pos[1]).toBeGreaterThan(stepped.target[1])
  })
})

describe("world3d input", () => {
  it("maps WASD and joystick into camera-relative axes", () => {
    const keys = axesFromKeys({
      forward: true,
      back: false,
      left: false,
      right: true,
      run: false,
    })
    expect(keys.x).toBe(1)
    expect(keys.z).toBe(1)
    expect(axesFromJoystick(0.02, 0.01)).toEqual({ x: 0, z: 0 })
    const cam = createCameraRigState([0, 0, 0])
    const move = cameraRelativeMove({ x: 0, z: 1 }, cam)
    expect(Math.hypot(move[0], move[2])).toBeGreaterThan(0.9)
    expect(joystickVisible({ width: 390, height: 844, coarsePointer: true })).toBe(true)
    expect(joystickVisible({ width: 1280, height: 800, coarsePointer: false })).toBe(false)
  })
})

describe("world3d picking and arrival", () => {
  it("resolves an NPC hit and fires interact only after arrival", () => {
    const ysra = HARBOR_GREYBOX_ACTORS.find((a) => a.id === "ysra-venn")!
    const hit = interactTargetFromHit({
      kind: "actor",
      point: ysra.position,
      actor: ysra,
    })
    expect(hit?.type).toBe("actor")
    const pending = beginApproach(hit!)
    expect(hasArrived([0, 0, 3.2], hit!)).toBe(false)
    const early = resolveArrival(pending, [0, 0, 3.2])
    expect(early.interact).toBeNull()
    const stand = approachPoint(hit!, [0, 0, 3.2])
    const late = resolveArrival(pending, stand)
    expect(late.interact?.type).toBe("actor")
    const offMesh = resolveArrival(pending, [ysra.position[0], 0, ysra.position[2] - 3.4], true)
    expect(offMesh.interact?.type).toBe("actor")
  })

  it("finds the tide register near its authored position", () => {
    const found = nearestInteractable([0.2, 0, 6.4], HARBOR_GREYBOX_LEVEL, HARBOR_GREYBOX_ACTORS)
    expect(found?.type).toBe("hotspot")
  })

  it("ignores sky and water meshes when picking a walk target", () => {
    expect(isAtmosphereObject("sky")).toBe(true)
    expect(isAtmosphereObject("water")).toBe(true)
    expect(isAtmosphereObject("quay")).toBe(false)
  })

  it("treats a click near a projected NPC as that actor", () => {
    const ysra = HARBOR_GREYBOX_ACTORS.find((a) => a.id === "ysra-venn")!
    const hit = nearestActorByScreen(
      { x: 220, y: 190 },
      [{ actor: ysra, point: { x: 218, y: 183 } }],
    )
    expect(hit?.id).toBe(ysra.id)
    expect(nearestActorByScreen({ x: 40, y: 40 }, [{ actor: ysra, point: { x: 218, y: 183 } }])).toBeNull()
  })
})

describe("world3d play camera", () => {
  it("frames the hero with nearby cast", () => {
    const framed = framePlayCameraTarget(
      [0, 0, 6.2],
      [
        { kind: "player", position: [0, 0, 6.2] },
        { kind: "npc", position: [-4, 0, 4.2] },
      ],
    )
    expect(framed[0]).toBeLessThan(0)
    expect(framed[0]).toBeGreaterThan(-3)
    expect(framed[2]).toBeGreaterThan(3.5)
    expect(framed[2]).toBeLessThan(6.2)
  })

  it("keeps the Harbor play camera close on phone and desktop", () => {
    expect(playCameraDistance(390)).toBe(8.1)
    expect(playCameraDistance(1440)).toBe(7.6)
    expect(playCameraDistance(390)).toBeGreaterThan(playCameraDistance(1440))
    expect(PLAY_CAMERA_ELEVATION).toBeLessThan(0.56)
  })
})

describe("world3d movement", () => {
  it("walks a path and stops at the last waypoint", () => {
    let mover = createMover([0, 0, 0])
    mover = setPath(mover, [
      [0, 0, 0],
      [0, 0, 2],
    ])
    for (let i = 0; i < 40; i++) mover = stepAlongPath(mover, 0.05, 3.35)
    expect(mover.position[2]).toBeGreaterThan(1.8)
    expect(mover.moving).toBe(false)
  })
})

describe("world3d actor materials", () => {
  it("treats omitted clothing metalness as cloth and leaves authored skin alone", () => {
    const root = new Group()
    const cloth = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ metalness: 1, roughness: 1 }))
    const skin = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ metalness: 0, roughness: 0.55 }))
    root.add(cloth, skin)
    expect(normalizeActorMaterials(root)).toBe(1)
    expect((cloth.material as MeshStandardMaterial).metalness).toBeLessThan(0.1)
    expect((skin.material as MeshStandardMaterial).metalness).toBe(0)
    expect(normalizeActorMaterials(root)).toBe(0)
  })
})
