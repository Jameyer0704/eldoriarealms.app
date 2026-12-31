"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import type { ActorSpec, Exit, InteractTarget, Vec3 } from "@/lib/world3d/types"
import { getRegisteredActorRenderer } from "@/lib/world3d/core/actor-registry"
import {
  beginApproach,
  clearApproach,
  resolveArrival,
  type ArrivalState,
} from "@/lib/world3d/core/arrival"
import {
  createCameraRigState,
  framePlayCameraTarget,
  orbitCamera,
  PLAY_CAMERA_ELEVATION,
  playCameraDistance,
  zoomCamera,
  type CameraRigState,
} from "@/lib/world3d/core/camera"
import { lanternPositions } from "@/lib/world3d/core/greybox"
import {
  applyKey,
  axesFromJoystick,
  axesFromKeys,
  cameraRelativeMove,
  combineAxes,
  EMPTY_KEYS,
  isMoving,
  TAP_DRAG_THRESHOLD_PX,
  type KeyState,
} from "@/lib/world3d/core/input"
import { lightingPreset } from "@/lib/world3d/core/lighting"
import {
  createMover,
  RUN_SPEED,
  setPath,
  SIM_DT_CAP,
  stepAlongPath,
  stepDirect,
  WALK_SPEED,
  type MoverState,
} from "@/lib/world3d/core/movement"
import { isGreyboxLevel } from "@/lib/world3d/core/level-kind"
import { createNavmesh, type NavmeshHandle } from "@/lib/world3d/core/navmesh"
import { disposeNavmeshSources, navmeshSourcesFromLevel } from "@/lib/world3d/core/navmesh-geometry"
import { FpsMeter, type PerfSample } from "@/lib/world3d/core/perf"
import {
  approachPoint,
  interactTargetFromHit,
  isAtmosphereObject,
  nearestActorByScreen,
  pickFromUserData,
} from "@/lib/world3d/core/picking"
import type { Pathfinder } from "@/lib/world3d/core/pathfinder"
import { straightLinePathfinder } from "@/lib/world3d/core/pathfinder"
import {
  profileFor,
  resolveQualitySetting,
  stepAutoQuality,
  type AutoQualityState,
  type QualityProfile,
  type QualitySetting,
  type QualityTier,
} from "@/lib/world3d/core/quality"
import { renderWorldActor } from "@/components/world3d/actor-bridge"
import { AuthoredLevel } from "@/components/world3d/authored-level"
import { CameraRig } from "@/components/world3d/camera-rig"
import { DestinationRing } from "@/components/world3d/destination-ring"
import { GreyboxLevel } from "@/components/world3d/greybox-level"
import { LightingRig } from "@/components/world3d/lighting-rig"
import { PlaceholderActor } from "@/components/world3d/placeholder-actor"
import { PostFx } from "@/components/world3d/post-fx"
import { RainParticles } from "@/components/world3d/rain-particles"
import type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"

export interface PointerSession {
  down: boolean
  dragging: boolean
  button: number
  startX: number
  startY: number
  lastX: number
  lastY: number
}

export interface WorldSceneHandle {
  keys: MutableRefObject<KeyState>
  joystick: MutableRefObject<{ x: number; y: number }>
  pointer: MutableRefObject<PointerSession>
}

export function WorldScene({
  props,
  profile,
  onProfile,
  onPerf,
  handle,
}: {
  props: WorldCanvasEngineProps
  profile: QualityProfile
  onProfile: (tier: QualityTier) => void
  onPerf: (sample: PerfSample) => void
  handle: WorldSceneHandle
}) {
  const { camera, gl, scene } = useThree()
  const playerActor = props.actors.find((a) => a.kind === "player") ?? props.actors[0]
  const spawn = playerActor?.position ?? props.level.spawn

  const mover = useRef<MoverState>(createMover(spawn, playerActor?.facing ?? 0))
  const playerPos = useRef<Vec3>([spawn[0], spawn[1], spawn[2]])
  const cameraTarget = useRef<Vec3>([spawn[0], spawn[1], spawn[2]])
  const playerGroup = useRef<THREE.Group>(null)
  const playDistance = props.hudSafeFrame
    ? playCameraDistance(typeof window !== "undefined" ? window.innerWidth : 1280)
    : createCameraRigState(spawn).distance
  const startRig = createCameraRigState(spawn)
  startRig.distance = playDistance
  if (props.hudSafeFrame) startRig.elevation = PLAY_CAMERA_ELEVATION
  const rig = useRef<CameraRigState>(startRig)
  const desiredDistance = useRef(playDistance)
  const arrival = useRef<ArrivalState>(clearApproach())
  const pathfinder = useRef<Pathfinder>(props.pathfinder ?? straightLinePathfinder())
  const nav = useRef<NavmeshHandle | null>(null)
  const fps = useRef(new FpsMeter())
  const autoQ = useRef<AutoQualityState>({
    tier: profile.tier,
    lowFpsSeconds: 0,
    highFpsSeconds: 0,
  })
  const qualityLock = useRef(0)
  const readySent = useRef(false)
  const readyFrames = useRef(0)
  const hudClock = useRef(0)
  const walkToRef = useRef<(point: Vec3, interact: InteractTarget | null) => void>(() => {})
  const pickAtRef = useRef<(x: number, y: number) => ReturnType<typeof pickFromUserData> | null>(
    () => null,
  )

  const [destView, setDestView] = useState<Vec3 | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [playerMoving, setPlayerMoving] = useState(false)
  const [navReady, setNavReady] = useState(false)
  const [levelReady, setLevelReady] = useState(false)

  const lighting = useMemo(
    () => lightingPreset(props.timeOfDay, props.weather),
    [props.timeOfDay, props.weather],
  )
  const greybox = isGreyboxLevel(props.level)
  const [authoredLanterns, setAuthoredLanterns] = useState<Vec3[]>([])
  const lanterns = useMemo(
    () => (greybox ? lanternPositions(props.level) : authoredLanterns),
    [authoredLanterns, greybox, props.level],
  )
  const markLevelReady = useCallback(() => setLevelReady(true), [])
  const renderer = props.actorRenderer ?? getRegisteredActorRenderer() ?? renderWorldActor
  const npcs = props.actors.filter((a) => a.kind !== "player")
  const livePlayer: ActorSpec = {
    ...(playerActor ?? {
      id: "player",
      kind: "player",
      modelId: "player",
      displayName: "You",
      position: spawn,
    }),
    position: [0, 0, 0],
    facing: 0,
    anim: playerMoving ? "walk" : "idle",
  }

  useEffect(() => {
    const nextPlayer = props.actors.find((a) => a.kind === "player")
    const spawnAt = nextPlayer?.position ?? props.level.spawn
    mover.current = createMover(spawnAt, nextPlayer?.facing ?? 0)
    playerPos.current = [...spawnAt]
    cameraTarget.current = [...spawnAt]
    const nextRig = createCameraRigState(spawnAt)
    if (props.hudSafeFrame) {
      nextRig.distance = playCameraDistance(typeof window !== "undefined" ? window.innerWidth : 1280)
      nextRig.elevation = PLAY_CAMERA_ELEVATION
    }
    rig.current = nextRig
    desiredDistance.current = nextRig.distance
    setDestView(null)
    arrival.current = clearApproach()
    readySent.current = false
    readyFrames.current = 0
    setNavReady(false)
    setLevelReady(greybox)
  }, [greybox, props.hudSafeFrame, props.level.locationId, props.level.spawn])

  useEffect(() => {
    let cancelled = false
    const sources = navmeshSourcesFromLevel(props.level)
    createNavmesh(sources)
      .then((handleNav) => {
        if (cancelled) {
          handleNav.dispose()
          return
        }
        nav.current = handleNav
        pathfinder.current = props.pathfinder ?? handleNav
        setNavReady(true)
      })
      .catch(() => {
        pathfinder.current = props.pathfinder ?? straightLinePathfinder()
        setNavReady(true)
      })
      .finally(() => disposeNavmeshSources(sources))
    return () => {
      cancelled = true
      nav.current?.dispose()
      nav.current = null
    }
  }, [props.level.locationId, props.pathfinder])

  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping
    gl.toneMappingExposure = lighting.exposure
    gl.outputColorSpace = THREE.SRGBColorSpace
    gl.info.autoReset = false
  }, [gl, lighting.exposure])

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const pointerNdc = useMemo(() => new THREE.Vector2(), [])

  const pickAt = useCallback(
    (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect()
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(scene.children, true)
      let ground: ReturnType<typeof pickFromUserData> | null = null
      for (const hit of hits) {
        if (isAtmosphereHit(hit.object)) continue
        let obj: THREE.Object3D | null = hit.object
        let picked: ReturnType<typeof pickFromUserData> | null = null
        while (obj) {
          const data = obj.userData as Record<string, unknown>
          if (data.pick) picked = pickFromUserData(data, [hit.point.x, hit.point.y, hit.point.z])
          obj = obj.parent
        }
        if (picked && picked.kind !== "ground") return picked
        if (!ground && hit.face) {
          ground = pickFromUserData({ pick: "ground" }, [hit.point.x, 0, hit.point.z])
        }
      }
      return ground
    },
    [camera, gl, pointerNdc, raycaster, scene],
  )

  const walkTo = useCallback((point: Vec3, interact: InteractTarget | null) => {
    const from = mover.current.position
    const goal = interact ? approachPoint(interact, from) : point
    const path = pathfinder.current.findPath(from, goal)
    const resolved = path.length > 0 ? path : [from, goal]
    mover.current = setPath(mover.current, resolved)
    setDestView(goal)
    if (interact) {
      arrival.current = beginApproach(interact)
      setSelectedId(interact.type === "actor" ? interact.actor.id : null)
    } else {
      arrival.current = clearApproach()
      setSelectedId(null)
    }
  }, [])

  useEffect(() => {
    pickAtRef.current = pickAt
    walkToRef.current = walkTo
  }, [pickAt, walkTo])

  useFrame((_, dt) => {
    const clamped = Math.min(dt, SIM_DT_CAP)
    const keyAxes = axesFromKeys(handle.keys.current)
    const joyAxes = axesFromJoystick(handle.joystick.current.x, handle.joystick.current.y)
    const axes = combineAxes(keyAxes, joyAxes)

    if (isMoving(axes)) {
      const dir = cameraRelativeMove(axes, rig.current)
      const speed = handle.keys.current.run ? RUN_SPEED : WALK_SPEED
      mover.current = stepDirect(mover.current, dir, clamped, speed)
      const snapped = pathfinder.current.closestPoint?.(mover.current.position)
      if (snapped) {
        mover.current = { ...mover.current, position: [snapped[0], 0, snapped[2]] }
      }
      setDestView(null)
      arrival.current = clearApproach()
    } else if (mover.current.path.length > 0) {
      mover.current = stepAlongPath(mover.current, clamped, WALK_SPEED)
      if (mover.current.path.length === 0) setDestView(null)
    }

    playerPos.current = mover.current.position
    cameraTarget.current = props.hudSafeFrame
      ? framePlayCameraTarget(mover.current.position, props.actors)
      : mover.current.position
    if (playerGroup.current) {
      playerGroup.current.position.set(
        mover.current.position[0],
        mover.current.position[1],
        mover.current.position[2],
      )
      playerGroup.current.rotation.y = mover.current.facing
    }
    if (mover.current.moving !== playerMoving) setPlayerMoving(mover.current.moving)

    const pathDone = !mover.current.moving && mover.current.path.length === 0
    const arrived = resolveArrival(arrival.current, mover.current.position, pathDone)
    arrival.current = arrived.state
    if (arrived.interact) props.onInteract?.(arrived.interact)
    if (arrived.exit && arrived.exit.type === "exit") props.onExit?.(arrived.exit.exit as Exit)

    const sampleFps = fps.current.tick(dt)
    if (props.quality === "auto" || props.quality === undefined) {
      if (qualityLock.current > 0) {
        qualityLock.current -= dt
      } else {
        autoQ.current = stepAutoQuality(autoQ.current, sampleFps, dt)
        if (autoQ.current.tier !== profile.tier) {
          qualityLock.current = 1.2
          onProfile(autoQ.current.tier)
        }
      }
    }

    hudClock.current += clamped
    const info = gl.info.render
    const sample: PerfSample = {
      fps: sampleFps,
      frameMs: fps.current.frameMs,
      drawCalls: info.calls,
      triangles: info.triangles,
      quality: profile.tier,
    }
    gl.info.reset()
    if (typeof window !== "undefined") {
      ;(window as unknown as { __WORLD3D_PERF__?: PerfSample }).__WORLD3D_PERF__ = sample
      if (process.env.NODE_ENV !== "production") {
        const projected = new THREE.Vector3()
        ;(
          window as unknown as {
            __WORLD3D_DEBUG__?: {
              player: Vec3
              camera: { x: number; y: number; z: number; distance: number }
              actors: { id: string; name: string; kind: string; point: { x: number; y: number } }[]
              skyTop: string | null
              project: (point: Vec3) => { x: number; y: number }
            }
          }
        ).__WORLD3D_DEBUG__ = {
          player: playerPos.current,
          camera: {
            x: camera.position.x,
            y: camera.position.y,
            z: camera.position.z,
            distance: rig.current.distance,
          },
          actors: props.actors
            .filter((actor) => actor.kind !== "player")
            .map((actor) => ({
              id: actor.id,
              name: actor.displayName,
              kind: actor.kind,
              point: (() => {
                projected.set(actor.position[0], actor.position[1] + 1.1, actor.position[2]).project(camera)
                const rect = gl.domElement.getBoundingClientRect()
                return {
                  x: rect.left + ((projected.x + 1) / 2) * rect.width,
                  y: rect.top + ((1 - projected.y) / 2) * rect.height,
                }
              })(),
            })),
          skyTop: readSkyTop(scene),
          project: (point) => {
            projected.set(point[0], point[1], point[2]).project(camera)
            const rect = gl.domElement.getBoundingClientRect()
            return {
              x: rect.left + ((projected.x + 1) / 2) * rect.width,
              y: rect.top + ((1 - projected.y) / 2) * rect.height,
            }
          },
        }
      }
    }
    if (hudClock.current >= 0.25) {
      hudClock.current = 0
      onPerf(sample)
    }

    if (navReady && levelReady && !readySent.current) {
      readyFrames.current += 1
      if (readyFrames.current >= 3) {
        readySent.current = true
        props.onReady?.()
      }
    }
  })

  useEffect(() => {
    const el = gl.domElement
    const session = handle.pointer.current

    const onDown = (e: PointerEvent) => {
      session.down = true
      session.dragging = false
      session.button = e.button
      session.startX = e.clientX
      session.startY = e.clientY
      session.lastX = e.clientX
      session.lastY = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!session.down) return
      const dx = e.clientX - session.lastX
      const dy = e.clientY - session.lastY
      session.lastX = e.clientX
      session.lastY = e.clientY
      const dist = Math.hypot(e.clientX - session.startX, e.clientY - session.startY)
      if (dist > TAP_DRAG_THRESHOLD_PX) session.dragging = true
      if (session.dragging) {
        rig.current = orbitCamera(rig.current, dx * 0.005, -dy * 0.004)
      }
    }
    const onUp = (e: PointerEvent) => {
      if (!session.down) return
      const wasDrag = session.dragging
      session.down = false
      session.dragging = false
      if (wasDrag) return
      if (session.button !== 0 && e.pointerType !== "touch") return
      const rect = el.getBoundingClientRect()
      const projected = props.actors
        .filter((actor) => actor.kind !== "player")
        .map((actor) => {
          const point = new THREE.Vector3(actor.position[0], actor.position[1] + 1.05, actor.position[2]).project(
            camera,
          )
          return {
            actor,
            point: {
              x: rect.left + ((point.x + 1) / 2) * rect.width,
              y: rect.top + ((1 - point.y) / 2) * rect.height,
            },
          }
        })
      const hit = pickAtRef.current(e.clientX, e.clientY)
      const hitInteract = hit ? interactTargetFromHit(hit) : null
      if (hit && hitInteract) {
        walkToRef.current(hit.point, hitInteract)
        return
      }
      const screenActor = nearestActorByScreen({ x: e.clientX, y: e.clientY }, projected, 28)
      if (screenActor) {
        walkToRef.current(screenActor.position, { type: "actor", actor: screenActor })
        return
      }
      if (!hit) return
      walkToRef.current(hit.point, null)
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      desiredDistance.current = zoomCamera(
        { ...rig.current, distance: desiredDistance.current },
        e.deltaY * 0.012,
      ).distance
    }
    const onContext = (e: Event) => e.preventDefault()

    el.addEventListener("pointerdown", onDown)
    el.addEventListener("pointermove", onMove)
    el.addEventListener("pointerup", onUp)
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("contextmenu", onContext)
    return () => {
      el.removeEventListener("pointerdown", onDown)
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerup", onUp)
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("contextmenu", onContext)
    }
  }, [camera, gl, handle.pointer, props.level, props.actors])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      handle.keys.current = applyKey(handle.keys.current, e.code, true)
    }
    const up = (e: KeyboardEvent) => {
      handle.keys.current = applyKey(handle.keys.current, e.code, false)
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [handle.keys])

  const rainCount = Math.round(profile.rainCount * (props.weather === "storm" ? 1.35 : 1))

  return (
    <>
      <LightingRig lighting={lighting} profile={profile} lanterns={lanterns} player={playerPos} />
      <CameraRig
        rig={rig}
        player={cameraTarget}
        desiredDistance={desiredDistance}
        hudSafeFrame={props.hudSafeFrame === true}
      />
      {greybox ? (
        <GreyboxLevel
          level={props.level}
          weather={props.weather}
          wetness={lighting.wetness}
          waterColor={lighting.waterColor}
          profile={profile}
          contactOpacity={lighting.contactOpacity}
        />
      ) : (
        <AuthoredLevel
          level={props.level}
          weather={props.weather}
          wetness={lighting.wetness}
          profile={profile}
          onLanterns={setAuthoredLanterns}
          onBuilt={markLevelReady}
        />
      )}
      {npcs.map((actor) => {
        if (renderer) {
          return (
            <group
              key={actor.id}
              position={actor.position}
              rotation={[0, actor.facing ?? 0, 0]}
              userData={{ pick: "actor", actor }}
            >
              {renderer({
                actor,
                moving: false,
                selected: selectedId === actor.id,
              })}
            </group>
          )
        }
        return (
          <PlaceholderActor
            key={actor.id}
            actor={actor}
            moving={false}
            selected={selectedId === actor.id}
          />
        )
      })}
      <group ref={playerGroup} position={spawn} rotation={[0, playerActor?.facing ?? 0, 0]}>
        {renderer ? (
          renderer({ actor: { ...livePlayer, position: [0, 0, 0] }, moving: playerMoving, selected: false })
        ) : (
          <PlaceholderActor
            actor={{ ...livePlayer, position: [0, 0, 0], facing: 0 }}
            moving={playerMoving}
            selected={false}
          />
        )}
      </group>
      <DestinationRing position={destView} />
      <RainParticles
        count={rainCount}
        intensity={lighting.rainIntensity}
        storm={props.weather === "storm"}
      />
      <PostFx profile={profile} lighting={lighting} />
    </>
  )
}

export function createWorldSceneHandle(): WorldSceneHandle {
  return {
    keys: { current: { ...EMPTY_KEYS } },
    joystick: { current: { x: 0, y: 0 } },
    pointer: {
      current: {
        down: false,
        dragging: false,
        button: 0,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
      },
    },
  }
}

function softwareRenderer(): boolean {
  if (typeof document === "undefined") return false
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl") ?? canvas.getContext("experimental-webgl")
    if (!gl || !(gl instanceof WebGLRenderingContext)) return false
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? "") : ""
    return /swiftshader|llvmpipe|softpipe|software/i.test(renderer)
  } catch {
    return false
  }
}

export function initialQuality(setting: QualitySetting | undefined, width: number): QualityTier {
  const tier = resolveQualitySetting(setting ?? "auto", width)
  if ((!setting || setting === "auto") && softwareRenderer()) return "low"
  return tier
}

export function profileFromTier(tier: QualityTier): QualityProfile {
  return profileFor(tier)
}

function readSkyTop(scene: THREE.Scene): string | null {
  const sky = scene.getObjectByName("sky") as THREE.Mesh | undefined
  const material = sky?.material as THREE.ShaderMaterial | undefined
  const color = material?.uniforms?.uTop?.value as THREE.Color | undefined
  return color?.getHexString ? `#${color.getHexString()}` : null
}

function isAtmosphereHit(object: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object
  while (current) {
    if (isAtmosphereObject(current.name)) return true
    current = current.parent
  }
  return false
}
