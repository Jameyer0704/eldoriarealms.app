"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { persistWorld2dPosition } from "@/app/actions/world2d-position-actions"
import { conditionsForLocation, filterHotspotsForView } from "@/lib/game/explore/conditions"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { logger } from "@/lib/logger"
import { cn } from "@/lib/utils"
import { ensureGroundFloorPipeline, WORLD2D_GROUND_FLOOR_PIPELINE } from "@/components/world2d/ground-floor"
import { applyMoodWash, ensureMoodWashPipeline, syncMoodWash, WORLD2D_MOOD_WASH_PIPELINE } from "@/components/world2d/mood-wash"
import { GROUND_EDGE_VIGNETTE, GROUND_FLOOR_GAIN, GROUND_FLOOR_LIFT, POOL_ALPHA, applyFigureMoon, ensureFigureMoonPipeline, syncFigureMoon, WORLD2D_FIGURE_MOON_PIPELINE } from "@/components/world2d/figure-moon"
import {
  cameraZoomForViewport,
  cameraZoomWithUserMultiplier,
  clampCameraScroll,
  clampCameraUserZoomMultiplier,
  followCameraWithDeadzone,
} from "@/lib/world2d/camera"
import { LOGICAL_TILE_PX, PHONE_REFERENCE_CSS_WIDTH } from "@/lib/world2d/constants"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import {
  bindWorld2dTypingGuard,
  createWorld2dInput,
  keyboardFromHeldKeys,
  shouldIgnoreWorld2dHotkeys,
  syncWorld2dKeyboardCapture,
} from "@/lib/world2d/input"
import { findPath, nearestWalkableTile } from "@/lib/world2d/pathfinding"
import { createPlayer, queuePlayerSpriteLoads, type PlayerHandle } from "@/lib/world2d/player"
import {
  PLAYER_IDLE_TEXTURE,
  PLAYER_WALK_TEXTURE,
  probePlayerIdleV14Present,
  resolvePlayerIdleSheet,
  setActivePlayerIdleSheet,
} from "@/lib/world2d/player/anims"
import {
  WORLD2D_ACTORS_CHANGED_EVENT,
  desiredActorMarkers,
  desiredActorMarkersFromMap,
  planActorMarkerSync,
  visibleMapNpcs,
  world2dActorMarkerKey,
  type ActorMarkerSnapshot,
} from "@/lib/world2d/player/actor-markers"
import { clampFeetMove, feetStepBlocked, feetTile, mergeBlockedRects, unstickFeet } from "@/lib/world2d/player/collision"
import {
  ABOVE_LAYER_DEPTH,
  YSORT_TILE_LAYERS,
  tileFeetDepth,
} from "@/lib/world2d/player/depth"
import { createInteractSubmitGate } from "@/lib/world2d/player/interact-gate"
import {
  animatedGidAt,
  collectAnimatedTileCells,
  type AnimatedTileCell,
} from "@/lib/world2d/player/tile-anim"
import {
  indexExploreScenesByCanonicalId,
  lookupExploreScene,
  sliceRegionIdForExploreLocation,
} from "@/lib/world2d/location-id"
import {
  createWorld2dPersistClient,
  createWorld2dPersistScheduler,
  WORLD2D_NEAR_HOTSPOT_EVENT,
  type World2dPersistScheduler,
} from "@/lib/world2d/player/persist"
import { createInteractRegistry } from "@/lib/world2d/player/interact-registry"
import { createWorld2dGameplayHooks } from "@/lib/world2d/player/hooks"
import { resolvePlayableSpawn } from "@/lib/world2d/spawn"
import {
  encounterTriggerTiles,
  encounterTriggersFromExploreScenes,
  encounterTriggersFromRegionJson,
} from "@/lib/world2d/encounters"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import { resolveWorld2dHotspot } from "@/lib/world2d/interact/resolve"
import {
  interiorMapIdForDoor,
  interiorMapIdForLocation,
  interiorMapUrl,
  isWorld2dInteriorMapId,
  type World2dInteriorMapId,
} from "@/lib/world2d/interior-maps"
import { createWorld2dDmHandlers } from "@/lib/world2d/interact/handoff"
import { queueMarkerLoads } from "@/lib/world2d/interact"
import { createNpcAnimations, queueNpcSpriteLoads } from "@/lib/world2d/npc"
import {
  createCreatureAnimations,
  queueCreatureSpriteLoads,
} from "@/lib/world2d/models/creatures/phaser-adapter"
import { playWorld2dInteractSfx } from "@/lib/world2d/interact/sfx"
import { type NpcTalkContext } from "@/lib/world2d/npc/context"
import { commitNpcTalk } from "@/lib/world2d/npc/talk"
import { readWorldClock } from "@/lib/game/world-clock"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { DialoguePanel } from "@/components/world2d/dialogue-panel"
import { InteractPrompt } from "@/components/world2d/interact-prompt"
import type { PromptVerb } from "@/lib/world2d/interact/objects"
import {
  readMapContract,
  resolveEmbeddedTilesetFrame,
  tilesetImageUrl,
  type LoadedMapContract,
  type TiledMapJson,
} from "@/lib/world2d/player/map-contract"
import { pathSteerVector } from "@/lib/world2d/player/movement"
import { sceneActorFactoryReady } from "@/lib/world2d/player/scene-actors"
import { canvasShowsWorld2dScene, paintWorld2dSceneCover } from "@/lib/world2d/player/scene-cover"
import { markTravelPhase } from "@/lib/world2d/player/travel-timing"
import { loadOptionalWorld2dModules, type OptionalWorld2dModules } from "@/lib/world2d/player/optional-modules"
import { isFpsDebugEnabled, ObjectPool, renderScaleForViewport } from "@/lib/world2d/player/performance"
import {
  applyWorld2dCanvasScale,
  buildDefaultWorld2dAssetManifest,
  createWorld2dBootGuard,
  ensureNamedPlaceholder,
  ensurePlaceholderTextures,
  ensureSpritesheetFrames,
  ensureTextureOrPlaceholder,
  queueWorld2dManifestLoads,
  resizeTimeOfDayTint,
  setTimeOfDayTint,
  shouldAcceptWorld2dBoot,
  sortActorsByDepth,
  tilesetSliceSize,
  world2dCameraZoomForDpr,
} from "@/lib/world2d/render"
import {
  findDoorAt,
  findSpawnPoint,
  findDoorForInteract,
  persistedPositionAfterTransition,
  planDoorTransition,
  regionWarpAsTravel,
  sliceRegionFromTargetMap,
  type WorldDoor,
} from "@/lib/world2d/player/transitions"
import {
  buildWorld2dHotspotRequest,
  buildWorld2dWarpRequest,
  hintForHotspotAction,
  isWorld2dDmVerb,
} from "@/lib/world2d/dm-handoff"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { parseWorld2dPosition } from "@/lib/world2d/position"
import { questMarkerFrame } from "@/lib/world2d/quest-markers"
import { loadSliceRegion } from "@/lib/world2d/region-loader"
import { regionMapUrl } from "@/lib/world2d/tile-manifest"
import {
  getSpritesV1Textures,
  spritesV1CharacterForNpc,
  spritesV1IdleAnimKey,
  spritesV1WalkAnimKey,
  WORLD_UI_ATLAS_KEY,
  worldUiHitAreaLogicalPx,
  npcFacingToWalkDirection,
} from "@/lib/world2d/sprites-v1"
import {
  createExploreWorldSpriteAnimations,
  playExploreWorldNpcAnim,
  queueExploreWorldSpriteLoads,
  spawnExploreWorldNpc,
} from "@/lib/world2d/models/characters/explore-world-sprites"
import { queueWorld2dSpriteLoads, createSpritesV1Animations } from "@/lib/world2d/phaser-assets"
import {
  authoredWorldTextureKeys,
  createAuthoredWorldCharacterAnimations,
  playAuthoredWorldNpcAnim,
  queueAuthoredWorldCharacterLoads,
  spawnAuthoredWorldNpc,
} from "@/lib/world2d/models/characters/phaser-adapter"
import { authoredWorldCharacter } from "@/lib/world2d/models/characters/world-visual"
import type { LoadedWorldRegion, World2dPersistedPosition, WorldRegionWarp } from "@/lib/world2d/types"
import type { WorldView2DProps } from "@/components/world2d/world-view-2d"
import { VirtualJoystick } from "@/components/world2d/virtual-joystick"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { CollisionGrid } from "@/lib/world2d/types"

type HubNpcSpawn = ExploreScene["npcSpawns"][number]

const TAP_MOVE_CANCEL_PX = 14
const WHEEL_ZOOM_STEP = 0.07
const ABOVE_DEPTH = ABOVE_LAYER_DEPTH
const DOOR_TEXTURE = "world2d-door-entrance"
const TRAVEL_TEXTURE = "world2d-door-threshold"

type SceneDeps = {
  region: LoadedWorldRegion
  hubScene: ExploreScene
  hubChunk: { chunkX: number; chunkY: number }
  spawn: World2dPersistedPosition
  mapJson: TiledMapJson
  mapContract: LoadedMapContract
  collision: CollisionGrid
  doors: WorldDoor[]
  optional: OptionalWorld2dModules
  getStoryMemory: () => WorldView2DProps["storyMemory"]
  getVisibleNpcSpawns: () => HubNpcSpawn[]
  persistNote: (pos: World2dPersistedPosition, moving: boolean) => void
  persistNow: (pos: World2dPersistedPosition) => void
  setNearHotspot: (id: string | null) => void
  requestInteract: () => void
  onWarp: (warp: WorldRegionWarp) => void
  onDoorTravel: (door: WorldDoor) => void
  freezeWorld2dSceneCover: () => void
  noteSceneReady: () => void
  getBaseZoom: () => number
  setBaseZoom: (z: number) => void
  onSceneCreateFailed: () => void
  input: ReturnType<typeof createWorld2dInput>
  joystickRef: { current: { x: number; y: number } }
  fpsRef: { current: number }
  getTimeOfDay: () => string
  setLoadProgress: (value: number) => void
}

function measureParentSize(el: HTMLElement): { width: number; height: number } {
  const width = el.clientWidth || PHONE_REFERENCE_CSS_WIDTH
  const height = el.clientHeight || Math.max(320, Math.floor(width * 0.72))
  return { width, height }
}

/**
 * Phaser centres its zoom on scroll + camera size / 2, and the camera size is the
 * backing store. When the backing store is smaller than the CSS size (desktop
 * render scale < 1), the visible world shifts. Offset the scroll so the framing
 * matches a full-CSS-resolution backing store (da6e79a).
 */
function phaserScrollForBacking(
  cam: { width: number; height: number },
  canvas: HTMLCanvasElement | null | undefined,
  scrollX: number,
  scrollY: number,
): { x: number; y: number } {
  if (!canvas || canvas.width <= 0 || canvas.height <= 0) return { x: scrollX, y: scrollY }
  if (canvas.width >= (canvas.clientWidth || canvas.width)) return { x: scrollX, y: scrollY }
  const cssW = canvas.clientWidth || canvas.width
  const cssH = canvas.clientHeight || canvas.height
  return {
    x: scrollX + ((cssW - cam.width) / 2),
    y: scrollY + ((cssH - cam.height) / 2),
  }
}

function applyWorldCanvas(game: import("phaser").Game, cssWidth: number, cssHeight: number) {
  const dpr = renderScaleForViewport(cssWidth, typeof window === "undefined" ? 1 : window.devicePixelRatio)
  const backing = applyWorld2dCanvasScale(game, cssWidth, cssHeight, dpr)
  // A desktop backing store below the CSS size is stretched by the browser.
  // Nearest-neighbour upscaling keeps edges sharp instead of blurring them.
  if (game.canvas) {
    game.canvas.style.imageRendering = backing.width < cssWidth ? "pixelated" : ""
  }
  const scene = game.scene.getScene("WorldScene") as {
    cameras?: { main?: { setSize: (w: number, h: number) => void } }
  } | null
  scene?.cameras?.main?.setSize(backing.width, backing.height)
  return backing
}

async function fetchMapJson(url: string): Promise<TiledMapJson> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`world2d_map_fetch_failed:${url}`)
  return (await res.json()) as TiledMapJson
}

function doorsFromRegion(region: LoadedWorldRegion, contract: LoadedMapContract): WorldDoor[] {
  const positions = mapObjectPositions(region.regionId)
  const parsed = new Map(contract.objects.doors.map((door) => [door.id, door]))
  const doors: WorldDoor[] = []
  for (const door of positions.doors) {
    const source = parsed.get(door.name)
    doors.push({
      kind: "door",
      id: door.name,
      x: door.tileX * LOGICAL_TILE_PX,
      y: door.tileY * LOGICAL_TILE_PX,
      width: LOGICAL_TILE_PX,
      height: LOGICAL_TILE_PX,
      targetMap:
        source?.targetMap ||
        interiorMapIdForDoor({ id: door.name, locationId: source?.locationId }) ||
        source?.locationId ||
        "",
      targetSpawn: source?.targetSpawn ?? "default",
      locked: source?.locked ?? false,
      label: source?.label ?? door.name,
      tileX: door.tileX,
      tileY: door.tileY,
      standTileX: door.standTileX,
      standTileY: door.standTileY,
      ...(source?.locationId ? { locationId: source.locationId } : {}),
    })
  }
  for (const warp of positions.warps) {
    const source = parsed.get(warp.name)
    const regionWarp = region.warps.find((entry) => entry.id === warp.name)
    doors.push({
      kind: "travel",
      id: warp.name,
      x: warp.tileX * LOGICAL_TILE_PX,
      y: warp.tileY * LOGICAL_TILE_PX,
      width: source?.width ?? LOGICAL_TILE_PX,
      height: source?.height ?? LOGICAL_TILE_PX,
      targetMap: warp.toRegionId ?? source?.targetMap ?? regionWarp?.toRegionId ?? source?.locationId ?? "",
      targetSpawn: source?.targetSpawn ?? regionWarp?.toSpawnKey ?? "default",
      locked: source?.locked ?? false,
      label: source?.label ?? regionWarp?.label ?? warp.name,
      tileX: warp.tileX,
      tileY: warp.tileY,
      standTileX: warp.standTileX,
      standTileY: warp.standTileY,
      ...(source?.locationId ? { locationId: source.locationId } : {}),
    })
  }
  if (doors.length > 0) return doors
  if (contract.objects.doors.length > 0) return contract.objects.doors
  return region.warps.map((warp) =>
    regionWarpAsTravel({
      ...warp,
      tilePx: LOGICAL_TILE_PX,
    }),
  )
}

function npcsFromMapObjects(regionId: LoadedWorldRegion["regionId"]) {
  return mapObjectPositions(regionId).npcs.map((npc) => {
    const npcId = npc.npcId ?? npc.name
    return {
      npcId,
      hotspotId: canonicalHotspotId(`hs-npc-${npcId}`),
      tileX: npc.tileX,
      tileY: npc.tileY,
      x: npc.tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
      y: npc.tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
      locationId: "",
    }
  })
}

function spawnPixels(
  _region: LoadedWorldRegion,
  _contract: LoadedMapContract,
  spawn: World2dPersistedPosition,
): { x: number; y: number } {
  return tileCenterPx(spawn.tileX, spawn.tileY)
}

export default function WorldView2DInner(props: WorldView2DProps) {
  const {
    sessionId,
    regionId: initialRegionId,
    scene,
    exploreScenesByLocationId,
    storyMemory,
    allowMature,
    disabled = false,
    persistProgress = true,
    spawnSeed,
    className,
    onSubmitExploreTurn,
    fallback,
  } = props

  const containerRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLCanvasElement>(null)
  const coverFrameHeld = useRef(false)
  const gameRef = useRef<import("phaser").Game | null>(null)
  const joystickVec = useRef({ x: 0, y: 0 })
  const fpsRef = useRef(0)
  const inputRef = useRef(createWorld2dInput())
  const persistNoteRef = useRef<(pos: World2dPersistedPosition, moving: boolean) => void>(() => undefined)
  const persistNowRef = useRef<(pos: World2dPersistedPosition) => void>(() => undefined)
  const persistSchedulerRef = useRef<World2dPersistScheduler | null>(null)
  const persistClientRef = useRef(createWorld2dPersistClient({
    persist: (pos) =>
      persistProgress ? persistWorld2dPosition(sessionId, pos) : Promise.resolve(),
  }))
  const interactRegistryRef = useRef(createInteractRegistry())
  const interactPromptRef = useRef<string | null>(null)
  const nearestInteractRef = useRef<{ kind: string; payload?: unknown } | null>(null)
  const gameplayHooksRef = useRef(createWorld2dGameplayHooks())
  const persistSaveCountRef = useRef(0)
  const runInteractRef = useRef<() => void>(() => undefined)
  const interactGateRef = useRef(createInteractSubmitGate())
  const onWarpRef = useRef<(warp: WorldRegionWarp) => void>(() => undefined)
  const onDoorTravelRef = useRef<(door: WorldDoor) => void>(() => undefined)
  const regionRef = useRef<LoadedWorldRegion | null>(null)
  const spawnRef = useRef<World2dPersistedPosition | null>(null)
  const pendingSpawnKeyRef = useRef("default")
  const hubSceneRef = useRef<ExploreScene | null>(null)
  const hubChunkRef = useRef({ chunkX: 1, chunkY: 1 })
  const storyMemoryRef = useRef<WorldView2DProps["storyMemory"]>(storyMemory)
  const visibleNpcSpawnsRef = useRef<HubNpcSpawn[]>([])
  const nearHotspotRef = useRef<string | null>(null)
  const bootCountRef = useRef(0)
  const bootGuardRef = useRef(createWorld2dBootGuard())
  const timeOfDayRef = useRef("afternoon")
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadProgress, setLoadProgress] = useState(0)
  const [warpRegionId, setWarpRegionId] = useState<LoadedWorldRegion["regionId"] | null>(null)
  const [nearHotspot, setNearHotspot] = useState<string | null>(null)
  const [interactPrompt, setInteractPrompt] = useState<string | null>(null)
  const [clientTurn, setClientTurn] = useState(0)
  const [fps, setFps] = useState(0)
  const [showFps, setShowFps] = useState(false)
  const [interiorMapId, setInteriorMapId] = useState<World2dInteriorMapId | null>(
    () => interiorMapIdForLocation(scene.locationId),
  )
  const [promptVerb, setPromptVerb] = useState<PromptVerb>("Talk")
  const [promptMobile, setPromptMobile] = useState(false)
  const [dialogue, setDialogue] = useState<NpcTalkContext | null>(null)
  const [signText, setSignText] = useState<string | null>(null)
  const [chromeInsetPx, setChromeInsetPx] = useState(16)
  const interiorMapIdRef = useRef<World2dInteriorMapId | null>(interiorMapId)
  const setDialogueRef = useRef(setDialogue)
  const setSignTextRef = useRef(setSignText)
  const setPromptVerbRef = useRef(setPromptVerb)
  const setInteriorMapIdRef = useRef(setInteriorMapId)

  const sceneRegionId = sliceRegionIdForExploreLocation(scene.locationId)
  const regionId = warpRegionId ?? sceneRegionId ?? initialRegionId
  const mapBootKey = interiorMapId ?? regionId

  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const conditionContext = useMemo(
    () => conditionsForLocation(scene, storyMemory, allowMature),
    [allowMature, scene, storyMemory],
  )

  const sceneMap = useMemo(
    () => indexExploreScenesByCanonicalId(exploreScenesByLocationId),
    [exploreScenesByLocationId],
  )
  const region = useMemo(() => loadSliceRegion(regionId, sceneMap), [regionId, sceneMap])
  const hubScene = useMemo(
    () => lookupExploreScene(exploreScenesByLocationId, region.hubLocationId) ?? scene,
    [exploreScenesByLocationId, region.hubLocationId, scene],
  )

  const spawnExclusionTiles = useMemo(
    () =>
      encounterTriggerTiles([
        ...encounterTriggersFromRegionJson(region.regionId, region.triggers),
        ...encounterTriggersFromExploreScenes(
          region.regionId,
          region.chunks,
          exploreScenesByLocationId,
        ),
      ]),
    [exploreScenesByLocationId, region.chunks, region.regionId, region.triggers],
  )

  const holdWorld2dSceneCover = () => {
    const cover = coverRef.current
    if (!cover) return
    if (coverFrameHeld.current && cover.width > 1 && cover.height > 1) {
      cover.hidden = false
      return
    }
    const source = containerRef.current?.querySelector("canvas") ?? null
    paintWorld2dSceneCover(
      cover as unknown as Parameters<typeof paintWorld2dSceneCover>[0],
      source,
    )
    cover.hidden = false
  }
  const freezeWorld2dSceneCover = () => {
    coverFrameHeld.current = false
    holdWorld2dSceneCover()
    const cover = coverRef.current
    if (cover && cover.width > 1 && cover.height > 1) coverFrameHeld.current = true
    markTravelPhase("cover-shown")
  }
  const releaseWorld2dSceneCover = () => {
    coverFrameHeld.current = false
    if (coverRef.current && !coverRef.current.hidden) markTravelPhase("cover-hidden")
    if (coverRef.current) coverRef.current.hidden = true
  }

  const spawn = useMemo(
    () =>
      resolvePlayableSpawn({
        sessionId,
        regionId: region.regionId,
        persisted: parseWorld2dPosition(exploreState),
        spawnKey: pendingSpawnKeyRef.current,
        exclusionTiles: spawnExclusionTiles,
        ...(spawnSeed !== undefined ? { seed: spawnSeed } : {}),
      }),
    [exploreState, region, sessionId, spawnExclusionTiles, spawnSeed],
  )

  const persistSave = useCallback(
    (pos: World2dPersistedPosition) => {
      persistSaveCountRef.current += 1
      if (!persistProgress) return
      void persistClientRef.current.save(pos)
    },
    [persistProgress],
  )

  useEffect(() => {
    persistSchedulerRef.current = createWorld2dPersistScheduler({ save: persistSave })
    persistNoteRef.current = (pos, moving) => persistSchedulerRef.current?.note(pos, moving)
    persistNowRef.current = (pos) => persistSchedulerRef.current?.saveNow(pos)
    return () => {
      persistSchedulerRef.current?.flush()
      persistSchedulerRef.current = null
    }
  }, [persistSave])

  useEffect(() => {
    setWarpRegionId(null)
    setInteriorMapId(interiorMapIdForLocation(scene.locationId))
  }, [scene.locationId])

  interiorMapIdRef.current = interiorMapId
  setDialogueRef.current = setDialogue
  setSignTextRef.current = setSignText
  setPromptVerbRef.current = setPromptVerb
  setInteriorMapIdRef.current = setInteriorMapId

  const dmCtx = useMemo(
    () => ({
      sessionId,
      clientTurn,
      scene: hubScene,
      exploreState,
      conditionContext: {
        time: conditionContext.time,
        allowMature: conditionContext.allowMature,
        questFlags: conditionContext.questFlags,
      },
    }),
    [clientTurn, conditionContext, exploreState, hubScene, sessionId],
  )

  const hubChunk = useMemo(() => {
    const chunk = region.chunks.find((c) => c.locationId === hubScene.locationId)
    return chunk ?? { chunkX: 1, chunkY: 1 }
  }, [hubScene.locationId, region.chunks])

  const visibleNpcSpawns = useMemo(() => {
    const visibleIds = new Set(
      filterHotspotsForView(hubScene, conditionContext).map((h) => canonicalHotspotId(h.id)),
    )
    return hubScene.npcSpawns.filter(
      (s) => visibleIds.has(canonicalHotspotId(s.hotspotId)) || visibleIds.has(s.hotspotId),
    )
  }, [conditionContext, hubScene])
  const actorMarkerKey = useMemo(
    () => world2dActorMarkerKey(visibleNpcSpawns, storyMemory?.explore),
    [storyMemory, visibleNpcSpawns],
  )

  const onWarp = useCallback(
    async (warp: WorldRegionWarp) => {
      const nextRegion = warp.toRegionId
      const nextLoaded = loadSliceRegion(nextRegion, sceneMap)
      const nextSpawn = resolvePlayableSpawn({
        sessionId,
        regionId: nextRegion,
        persisted: null,
        spawnKey: warp.toSpawnKey,
        exclusionTiles: encounterTriggerTiles([
          ...encounterTriggersFromRegionJson(nextRegion, nextLoaded.triggers),
          ...encounterTriggersFromExploreScenes(
            nextRegion,
            nextLoaded.chunks,
            exploreScenesByLocationId,
          ),
        ]),
        ...(spawnSeed !== undefined ? { seed: spawnSeed } : {}),
      })
      persistNowRef.current({ ...nextSpawn, regionId: nextRegion })
      pendingSpawnKeyRef.current = warp.toSpawnKey
      setWarpRegionId(nextRegion)
      const nextHub = lookupExploreScene(exploreScenesByLocationId, nextLoaded.hubLocationId) ?? hubScene
      const { request, hint } = buildWorld2dWarpRequest({ ...dmCtx, scene: nextHub }, warp, region)
      void onSubmitExploreTurn(request, hint)
        .then(() => setClientTurn((t) => t + 1))
        .catch(() => undefined)
    },
    [dmCtx, exploreScenesByLocationId, hubScene, onSubmitExploreTurn, region, sceneMap, sessionId, spawnSeed],
  )

  const onDoorTravel = useCallback(
    (door: WorldDoor) => {
      const plan = planDoorTransition(door)
      if (!plan || plan.locked) return
      if (isWorld2dInteriorMapId(plan.targetMap)) {
        pendingSpawnKeyRef.current = plan.targetSpawn || "entry"
        setInteriorMapId(plan.targetMap)
        const hotspotId = door.locationId
          ? hubScene.hotspots.find((h) => h.id === door.id || h.refId === door.locationId)?.id ?? door.id
          : door.id
        const resolved = resolveWorld2dHotspot(hotspotId, hubScene, sceneMap)
        if (resolved) {
          const req = buildWorld2dHotspotRequest(
            { ...dmCtx, scene: resolved.scene },
            "go_through",
            resolved.hotspotId,
          )
          void onSubmitExploreTurn(req, hintForHotspotAction(resolved.scene, req, resolved.hotspotId)).catch(
            () => undefined,
          )
        }
        return
      }
      if (interiorMapIdRef.current && (plan.regionId || plan.targetMap === "harbor_estuary" || plan.targetMap === "rivervale")) {
        setInteriorMapId(null)
      }
      const warp = region.warps.find(
        (w) => w.toRegionId === plan.regionId || w.id === door.id || w.toSpawnKey === plan.targetSpawn,
      )
      if (warp) {
        void onWarp(warp)
        return
      }
      if (plan.regionId && plan.regionId !== region.regionId) {
        const nextLoaded = loadSliceRegion(plan.regionId, sceneMap)
        const nextSpawn = resolvePlayableSpawn({
          sessionId,
          regionId: plan.regionId,
          persisted: null,
          spawnKey: plan.targetSpawn,
          exclusionTiles: encounterTriggerTiles([
            ...encounterTriggersFromRegionJson(plan.regionId, nextLoaded.triggers),
            ...encounterTriggersFromExploreScenes(
              plan.regionId,
              nextLoaded.chunks,
              exploreScenesByLocationId,
            ),
          ]),
          ...(spawnSeed !== undefined ? { seed: spawnSeed } : {}),
        })
        persistNowRef.current(
          persistedPositionAfterTransition({
            currentRegionId: region.regionId,
            targetMap: plan.targetMap,
            tileX: nextSpawn.tileX,
            tileY: nextSpawn.tileY,
            facing: "down",
          }),
        )
        pendingSpawnKeyRef.current = plan.targetSpawn
        setWarpRegionId(plan.regionId)
        return
      }
      const hotspotId = door.locationId
        ? hubScene.hotspots.find((h) => h.id === door.id || h.refId === door.locationId)?.id ?? door.id
        : door.id
      const resolved = resolveWorld2dHotspot(hotspotId, hubScene, sceneMap)
      if (!resolved) return
      const req = buildWorld2dHotspotRequest(
        { ...dmCtx, scene: resolved.scene },
        "go_through",
        resolved.hotspotId,
      )
      void onSubmitExploreTurn(req, hintForHotspotAction(resolved.scene, req, resolved.hotspotId)).catch(
        () => undefined,
      )
    },
    [dmCtx, exploreScenesByLocationId, hubScene, onSubmitExploreTurn, onWarp, region.regionId, region.warps, sceneMap, sessionId, spawnSeed],
  )

  persistNoteRef.current = (pos, moving) => persistSchedulerRef.current?.note(pos, moving)
  persistNowRef.current = (pos) => persistSchedulerRef.current?.saveNow(pos)
  regionRef.current = region
  spawnRef.current = spawn
  hubSceneRef.current = hubScene
  hubChunkRef.current = hubChunk
  storyMemoryRef.current = storyMemory
  visibleNpcSpawnsRef.current = visibleNpcSpawns
  timeOfDayRef.current = conditionContext.time
  onWarpRef.current = (warp) => {
    void onWarp(warp)
  }
  onDoorTravelRef.current = onDoorTravel

  const runInteract = useCallback(async () => {
    const nearest = nearestInteractRef.current
    const hotspotId =
      nearHotspotRef.current ??
      (typeof nearest?.payload === "string" ? nearest.payload : null)
    if (disabled || !hotspotId) return
    if (!interactGateRef.current.tryBegin()) return
    const handlers = createWorld2dDmHandlers({
      dmCtx,
      submit: onSubmitExploreTurn,
      mapId: region.regionId,
      memory: storyMemoryRef.current,
      scenes: sceneMap,
    })
    try {
      const resolved = resolveWorld2dHotspot(hotspotId, hubScene, sceneMap)
      if (resolved?.verb === "talk") {
        const talk = commitNpcTalk({
          npcId: canonicalNpcId(resolved.hotspotId),
          mapId: region.regionId,
          locationId: resolved.scene.locationId,
          memory: storyMemoryRef.current,
          hotspotId: resolved.hotspotId,
        })
        setDialogue(talk)
        window.dispatchEvent(new Event("eldoria-world2d-talk"))
        await handlers.onTalk(talk)
      } else if (resolved) {
        await handlers.onHotspot(resolved.hotspotId)
      } else {
        const hs = hubScene.hotspots.find((h) => h.id === hotspotId)
        const verb = hs?.defaultAction ?? "inspect"
        const useVerb = isWorld2dDmVerb(verb as never) ? verb : "inspect"
        const req = buildWorld2dHotspotRequest(dmCtx, useVerb as never, hotspotId)
        await onSubmitExploreTurn(req, hintForHotspotAction(hubScene, req, hotspotId))
      }
      setClientTurn((t) => t + 1)
    } finally {
      interactGateRef.current.end()
    }
  }, [disabled, dmCtx, hubScene, onSubmitExploreTurn, region.regionId, sceneMap])
  runInteractRef.current = () => {
    void runInteract()
  }

  useEffect(() => {
    setShowFps(isFpsDebugEnabled(window.location.search))
    const mobile =
      window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= PHONE_REFERENCE_CSS_WIDTH
    setPromptMobile(mobile)
  }, [])

  useEffect(() => {
    if (!promptMobile) return
    const measure = () => {
      const sheet = document.querySelector<HTMLElement>('[data-testid="play-narration-sheet"]')
      if (!sheet) {
        setChromeInsetPx(16)
        return
      }
      const top = sheet.getBoundingClientRect().top
      setChromeInsetPx(Math.max(16, Math.round(window.innerHeight - top + 12)))
    }
    measure()
    const sheet = document.querySelector('[data-testid="play-narration-sheet"]')
    const observer = new MutationObserver(measure)
    if (sheet) observer.observe(sheet, { attributes: true, attributeFilter: ["data-expanded", "class"] })
    window.addEventListener("resize", measure)
    const timer = window.setInterval(measure, 300)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
      window.clearInterval(timer)
    }
  }, [promptMobile, dialogue, signText, nearHotspot])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let destroyed = false
    const bootGuard = bootGuardRef.current
    const bootId = bootGuard.next()
    setLoadProgress(0)
    setLoadFailed(false)

    const boot = async () => {
      let Phaser: typeof import("phaser")
      try {
        Phaser = await import("phaser")
      } catch (err) {
        logger.warn("world2d_phaser_unavailable", { reason: String(err) })
        setLoadFailed(true)
        return
      }
      if (!shouldAcceptWorld2dBoot({ destroyed, bootId, guard: bootGuard })) return

      const interiorId = interiorMapIdRef.current
      const mapUrl = interiorId ? interiorMapUrl(interiorId) : regionMapUrl(region.regionId)
      if (!mapUrl) {
        setLoadFailed(true)
        return
      }

      let mapJson: TiledMapJson
      try {
        mapJson = await fetchMapJson(mapUrl)
      } catch (err) {
        logger.warn("world2d_map_unavailable", { reason: String(err) })
        setLoadFailed(true)
        return
      }
      if (!shouldAcceptWorld2dBoot({ destroyed, bootId, guard: bootGuard })) return

      const idleV14Present = await probePlayerIdleV14Present()
      if (!shouldAcceptWorld2dBoot({ destroyed, bootId, guard: bootGuard })) return
      setActivePlayerIdleSheet(resolvePlayerIdleSheet(idleV14Present))

      const mapContract = readMapContract(mapJson)
      let collision = region.collision
      if (interiorId && mapContract.collision) collision = mapContract.collision
      const doors = interiorId ? mapContract.objects.doors : doorsFromRegion(region, mapContract)
      const optional = await loadOptionalWorld2dModules()
      if (!shouldAcceptWorld2dBoot({ destroyed, bootId, guard: bootGuard })) return

      const initialSize = measureParentSize(el)
      const zoomState = { base: cameraZoomForViewport(initialSize.width) }
      let phaserGame: import("phaser").Game | null = null
      let sceneReadyForCover = false
      const failSceneCreate = () => {
        if (destroyed) return
        phaserGame?.destroy(true)
        phaserGame = null
        gameRef.current = null
        releaseWorld2dSceneCover()
        setLoadFailed(true)
      }

      const deps: SceneDeps = {
        region: regionRef.current ?? region,
        hubScene: hubSceneRef.current ?? hubScene,
        hubChunk: hubChunkRef.current,
        spawn: spawnRef.current ?? spawn,
        mapJson,
        mapContract,
        collision,
        doors,
        optional,
        getStoryMemory: () => storyMemoryRef.current,
        getVisibleNpcSpawns: () => visibleNpcSpawnsRef.current,
        persistNote: (pos, moving) => persistNoteRef.current(pos, moving),
        persistNow: (pos) => persistNowRef.current(pos),
        setNearHotspot: (id) => {
          if (nearHotspotRef.current === id) return
          nearHotspotRef.current = id
          window.dispatchEvent(new CustomEvent(WORLD2D_NEAR_HOTSPOT_EVENT, { detail: id }))
        },
        requestInteract: () => runInteractRef.current(),
        onWarp: (w) => onWarpRef.current(w),
        onDoorTravel: (door) => onDoorTravelRef.current(door),
        freezeWorld2dSceneCover: () => freezeWorld2dSceneCover(),
        noteSceneReady: () => {
          sceneReadyForCover = true
          markTravelPhase("scene-ready")
        },
        getBaseZoom: () => zoomState.base,
        setBaseZoom: (z) => {
          zoomState.base = z
        },
        onSceneCreateFailed: failSceneCreate,
        input: inputRef.current,
        joystickRef: joystickVec,
        fpsRef,
        getTimeOfDay: () => timeOfDayRef.current,
        setLoadProgress: (value) => {
          if (!destroyed) setLoadProgress(value)
        },
      }

      class WorldScene extends Phaser.Scene {
        playerHandle!: PlayerHandle
        collisionGroup!: Phaser.Physics.Arcade.StaticGroup
        npcFeet: Array<{ sprite: Phaser.GameObjects.Sprite; npcId: string; hotspotId: string }> = []
        npcActors = new Map<
          string,
          {
            snapshot: ActorMarkerSnapshot
            sprite: Phaser.GameObjects.Sprite
            pin: Phaser.GameObjects.Image | null
            zone: Phaser.GameObjects.Zone
          }
        >()
        path: Array<{ col: number; row: number }> = []
        warpCooldown = 0
        userZoomMult = 1
        lastSafeFeet = { x: 0, y: 0 }
        warpArmed = false
        fading = false
        camScroll = { scrollX: 0, scrollY: 0 }
        npcHandle: {
          update: (dt: number, player: { x: number; y: number }) => void
          actors?:
            | (() => Array<{ npcId: string; facing: "left" | "right" | "up" | "down"; moving: boolean }>)
            | Array<{ npcId: string; state: { facing: "left" | "right" | "up" | "down"; mode: string } }>
        } | null = null
        worldClock = readWorldClock(undefined)
        storyMemory: unknown = null
        interactHandle: {
          update: (player: { x: number; y: number }) => void
          trigger: () => void
          nearest?: () => { kind?: string; hotspotId?: string; id?: string; npcId?: string } | null
          prompt?: () => { visible: boolean; verb: string; mobile: boolean }
        } | null = null
        ambientHandle: { update: (dt: number, player: { x: number; y: number }) => void; destroy: () => void } | null =
          null
        markerPool: ObjectPool<Phaser.GameObjects.Image> | null = null
        tapPointerId: number | null = null
        tapStartX = 0
        tapStartY = 0
        tapCancelled = false
        cursors!: Phaser.Types.Input.Keyboard.CursorKeys
        wasd!: Record<string, Phaser.Input.Keyboard.Key>
        shiftKey!: Phaser.Input.Keyboard.Key
        paintedLayers = new Map<string, Phaser.Tilemaps.TilemapLayer>()
        animatedCells: Array<AnimatedTileCell & { current: number }> = []
        animElapsed = 0

        constructor() {
          super("WorldScene")
        }

        lightPools = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Image>()

        /** Ground light pool under each figure at dusk/night, additive, below figures and above terrain. */
        syncLightPools(moonAlpha: number) {
          const figures: Phaser.GameObjects.Sprite[] = []
          if (this.playerHandle?.sprite) figures.push(this.playerHandle.sprite)
          for (const entry of this.npcFeet) if (entry.sprite) figures.push(entry.sprite)
          const key = "world2d-light-pool"
          if (moonAlpha > 0 && !this.textures.exists(key)) {
            const size = 128
            const tex = this.textures.createCanvas(key, size, size)
            if (tex) {
              const ctx = tex.getContext()
              const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
              g.addColorStop(0, "rgba(255,255,255,1)")
              g.addColorStop(0.45, "rgba(255,255,255,0.6)")
              g.addColorStop(0.8, "rgba(255,255,255,0.15)")
              g.addColorStop(1, "rgba(255,255,255,0)")
              ctx.fillStyle = g
              ctx.fillRect(0, 0, size, size)
              tex.refresh()
            }
          }
          const weights = (() => {
            let dusk = 0, night = 0
            for (const child of this.children.list as unknown as Array<{ texture?: { key?: string }; alpha?: number; visible?: boolean }>) {
              const k = child.texture?.key
              if (child.visible === false) continue
              if (k === "world2d-overlay-dusk") dusk = Math.max(dusk, child.alpha ?? 0)
              if (k === "world2d-overlay-night") night = Math.max(night, child.alpha ?? 0)
            }
            return { dusk: dusk / 0.55, night: night / 0.72 }
          })()
          const live = new Set(figures)
          for (const [sprite, pool] of this.lightPools) {
            if (!live.has(sprite)) {
              pool.destroy()
              this.lightPools.delete(sprite)
            }
          }
          for (const sprite of figures) {
            let pool = this.lightPools.get(sprite)
            if (moonAlpha <= 0 || !sprite.visible) {
              pool?.setVisible(false)
              continue
            }
            if (!pool) {
              pool = this.add.image(sprite.x, sprite.y, key)
              pool.setBlendMode(Phaser.BlendModes.ADD)
              this.lightPools.set(sprite, pool)
            }
            const fw = sprite.displayWidth
            const fh = sprite.displayHeight
            pool.setVisible(true)
            pool.setPosition(sprite.x, sprite.y - fh * 0.3)
            pool.setDisplaySize(fw * 1.6, fw * 1.6 * 0.6)
            pool.setDepth(sprite.depth - 0.8)
            if (weights.night >= weights.dusk) pool.setTint(0xc8d3e4)
            else pool.setTint(0xe6cfa6)
            pool.setAlpha(POOL_ALPHA * Math.min(1, moonAlpha))
          }
        }

        contactShadows = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Image>()

        /**
         * Soft contact shadow under each figure, only while the moonlight lift is
         * active (dusk/night vignette). It sits under the vignette so it darkens
         * with the scene, and is hidden by day so day renders unchanged.
         */
        syncContactShadows(moonAlpha: number) {
          const figures: Phaser.GameObjects.Sprite[] = []
          if (this.playerHandle?.sprite) figures.push(this.playerHandle.sprite)
          for (const entry of this.npcFeet) if (entry.sprite) figures.push(entry.sprite)
          const key = "world2d-contact-shadow"
          if (moonAlpha > 0 && !this.textures.exists(key)) {
            const w = 64, h = 32
            const tex = this.textures.createCanvas(key, w, h)
            if (tex) {
              const ctx = tex.getContext()
              ctx.save()
              ctx.scale(1, h / w)
              const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
              g.addColorStop(0, "rgba(8,10,18,1)")
              g.addColorStop(0.55, "rgba(8,10,18,0.75)")
              g.addColorStop(1, "rgba(8,10,18,0)")
              ctx.fillStyle = g
              ctx.fillRect(0, 0, w, w)
              ctx.restore()
              tex.refresh()
            }
          }
          const live = new Set(figures)
          for (const [sprite, shadow] of this.contactShadows) {
            if (!live.has(sprite)) {
              shadow.destroy()
              this.contactShadows.delete(sprite)
            }
          }
          for (const sprite of figures) {
            let shadow = this.contactShadows.get(sprite)
            if (moonAlpha <= 0 || !sprite.visible) {
              shadow?.setVisible(false)
              continue
            }
            if (!shadow) {
              shadow = this.add.image(sprite.x, sprite.y, key)
              this.contactShadows.set(sprite, shadow)
            }
            const fw = sprite.displayWidth
            shadow.setVisible(true)
            shadow.setPosition(sprite.x, sprite.y - 1)
            shadow.setDisplaySize(fw * 1.1, fw * 0.4)
            shadow.setDepth(sprite.depth - 0.5)
            shadow.setAlpha(0)
          }
        }

        groundVignettes?: Array<{ img: Phaser.GameObjects.Image; src: { alpha?: number } }>
        groundFloorCamera?: Phaser.Cameras.Scene2D.Camera
        sceneRestoreCamera?: Phaser.Cameras.Scene2D.Camera

        /**
         * Ground floor at dusk/night. The vignettes darken the walkable ground so
         * much that dark figures cannot reach 3:1. While a vignette shows, the
         * ground layers are redrawn above the vignette, brightened toward the
         * moonlit floor, and everything that is not ground (decor, roofs, props,
         * figures, shadows) is redrawn above that, so only the ground changes.
         * The vignette copies drawn last keep the screen edges dark.
         */
        syncGroundFloor(moonAlpha: number) {
          if (moonAlpha <= 0) {
            this.groundFloorCamera?.setVisible(false)
            this.sceneRestoreCamera?.setVisible(false)
            for (const layer of this.paintedLayers.values()) {
              const lp = layer as unknown as { resetPipeline?: () => unknown; pipeline?: { name?: string } }
              if (lp.pipeline?.name === WORLD2D_GROUND_FLOOR_PIPELINE) lp.resetPipeline?.()
            }
            for (const gv of this.groundVignettes ?? []) gv.img.setVisible(false)
            return
          }
          const main = this.cameras.main
          if (!this.groundFloorCamera) {
            this.groundFloorCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, "world2d-ground-floor")
            this.sceneRestoreCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, "world2d-scene-restore")
          }
          const ground = new Set<unknown>(
            [...this.paintedLayers.values()].filter((layer) => Math.round(layer.depth) === 0),
          )
          const vignettes = new Set<unknown>()
          let night = 0
          let dusk = 0
          for (const child of this.children.list as unknown as Array<{ texture?: { key?: string }; alpha?: number; depth?: number }>) {
            const k = child.texture?.key
            if (k === "world2d-overlay-dusk" || k === "world2d-overlay-night") vignettes.add(child)
            if (k === "world2d-overlay-night") night = Math.max(night, child.alpha ?? 0)
            if (k === "world2d-overlay-dusk") dusk = Math.max(dusk, child.alpha ?? 0)
          }
          const gcam = this.groundFloorCamera
          const rcam = this.sceneRestoreCamera!
          for (const cam of [gcam, rcam]) {
            cam.setVisible(true)
            cam.setViewport(main.x, main.y, main.width, main.height)
            cam.setZoom(main.zoom)
            cam.setScroll(main.scrollX, main.scrollY)
            cam.transparent = true
          }
          const lift = GROUND_FLOOR_LIFT * Math.min(1, moonAlpha)
          const tintV = Math.round(255 * (1 - lift * 0.0))
          void tintV
          const gp = ensureGroundFloorPipeline(Phaser, this.game)
          if (gp) {
            gp.gain = GROUND_FLOOR_GAIN
            gp.warm = night >= dusk ? [0.96, 0.99, 1.06] : [1.05, 1.0, 0.94]
          }
          for (const layer of ground) {
            const lp = layer as unknown as { setPipeline?: (n: string) => unknown; pipeline?: { name?: string } }
            if (gp && lp.pipeline?.name !== WORLD2D_GROUND_FLOOR_PIPELINE) lp.setPipeline?.(WORLD2D_GROUND_FLOOR_PIPELINE)
            const l = layer as unknown as { setTint?: (t: number) => unknown }
            const v = Math.round(255 - 0)
            void v
            l.setTint?.(0xffffff)
          }
          // Vignette copies at depth 1.5: above the ground (0) and below decor (3)
          // and every y-sorted object, so in the restore camera they darken only
          // the redrawn ground, keeping the screen-edge falloff.
          if (!this.groundVignettes && vignettes.size) {
            this.groundVignettes = []
            for (const v of vignettes) {
              const src = v as { texture?: { key?: string } }
              const key = src.texture?.key
              if (!key) continue
              const img = this.add.image(0, 0, key)
              img.setOrigin(0, 0)
              img.setScrollFactor(0)
              img.setDisplaySize(this.scale.width, this.scale.height)
              img.setBlendMode(Phaser.BlendModes.MULTIPLY)
              img.setDepth(1.5)
              this.groundVignettes.push({ img, src: v as { alpha?: number } })
            }
          }
          for (const gv of this.groundVignettes ?? []) {
            gv.img.setAlpha((gv.src.alpha ?? 0) * GROUND_EDGE_VIGNETTE)
            gv.img.setVisible((gv.src.alpha ?? 0) > 0)
          }
          const copies = new Set<unknown>((this.groundVignettes ?? []).map((g) => g.img))
          main.ignore([...copies] as Phaser.GameObjects.GameObject[])
          for (const child of this.children.list) {
            if (copies.has(child)) {
              gcam.ignore(child)
              continue
            }
            if (ground.has(child)) rcam.ignore(child)
            else gcam.ignore(child)
            if (vignettes.has(child)) { gcam.ignore(child); rcam.ignore(child) }
            const rc = child as unknown as { type?: string; depth?: number; scrollFactorX?: number }
            if (rc.type === "Rectangle" && rc.scrollFactorX === 0 && Math.abs((rc.depth ?? 0) - 2.5) < 0.01) rcam.ignore(child)
          }
          // Brighten the redrawn ground by an additive copy of itself.
          gcam.setAlpha(1)
          this.groundFloorLift = lift
          this.nightGround = night >= dusk
        }

        groundFloorLift = 0
        nightGround = false

        figureCamera?: Phaser.Cameras.Scene2D.Camera

        /**
         * The ambient dusk/night vignettes are multiply overlays at depth 9500+,
         * above every figure, so a moonlight lift painted on a figure is darkened
         * again by the vignette and cannot clear 3:1. While a lift is active, the
         * figures are redrawn by this camera, which renders after the main camera
         * and ignores everything except the figures. With no lift the camera is
         * hidden, so day and the plain dusk wash render exactly as before.
         */
        syncFigureCamera(moonAlpha: number) {
          const figures = new Set<unknown>([
            this.playerHandle?.sprite,
            ...this.npcFeet.map((entry) => entry.sprite),
          ])
          figures.delete(undefined)
          if (moonAlpha <= 0) {
            this.figureCamera?.setVisible(false)
            return
          }
          if (!this.figureCamera) {
            this.figureCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, "world2d-figures")
          }
          const cam = this.figureCamera
          const main = this.cameras.main
          cam.setVisible(true)
          cam.setViewport(main.x, main.y, main.width, main.height)
          cam.setZoom(main.zoom)
          cam.setScroll(main.scrollX, main.scrollY)
          cam.transparent = true
          for (const child of this.children.list) {
            if (!figures.has(child)) cam.ignore(child)
          }
        }

        applyCameraZoom() {
          const canvas = this.game.canvas
          const cssWidth = canvas?.clientWidth || this.scale.width
          const dpr = renderScaleForViewport(
            cssWidth,
            typeof window === "undefined" ? 1 : window.devicePixelRatio,
          )
          this.cameras.main.setZoom(
            world2dCameraZoomForDpr(cameraZoomWithUserMultiplier(deps.getBaseZoom(), this.userZoomMult), dpr),
          )
        }

        preload() {
          markTravelPhase("scene-create")
          deps.setLoadProgress(0.05)
          this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
            deps.setLoadProgress(Math.max(0.05, Math.min(0.95, value)))
          })
          this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: { key?: string; url?: string }) => {
            logger.warn("world2d_asset_failed", { key: file?.key ?? null, url: file?.url ?? null })
          })
          const interiorId = interiorMapIdRef.current
          const mapPath = interiorId ? interiorMapUrl(interiorId) : regionMapUrl(deps.region.regionId)
          if (mapPath) this.load.tilemapTiledJSON("region-map", mapPath)
          for (const tileset of deps.mapJson.tilesets) {
            if (!this.textures.exists(tileset.name)) {
              this.load.image(tileset.name, tilesetImageUrl(tileset.image, tileset.name))
            }
          }
          queueWorld2dSpriteLoads(this.load)
          queuePlayerSpriteLoads(this.load)
          queueAuthoredWorldCharacterLoads(this.load)
          queueExploreWorldSpriteLoads(this.load)
          queueNpcSpriteLoads(this.load)
          queueMarkerLoads(this.load)
          const creatureKeys = queueCreatureSpriteLoads(this.load)
          this.load.image(DOOR_TEXTURE, "/world/sprites/slice-markers/door-entrance-day.png")
          this.load.image(TRAVEL_TEXTURE, "/world/sprites/slice-markers/door-threshold-day.png")
          const queued = new Set<string>([
            "region-map",
            DOOR_TEXTURE,
            TRAVEL_TEXTURE,
            PLAYER_WALK_TEXTURE,
            PLAYER_IDLE_TEXTURE,
            WORLD_UI_ATLAS_KEY,
            ...deps.mapJson.tilesets.map((tileset) => tileset.name),
            ...creatureKeys,
            ...Object.keys(getSpritesV1Textures()).flatMap((character) => [
              `${character}-walk`,
              `${character}-idle`,
            ]),
          ])
          queueWorld2dManifestLoads(
            this.load,
            buildDefaultWorld2dAssetManifest({ regionId: deps.region.regionId, mapJson: deps.mapJson }),
            (key) => queued.has(key) || this.textures.exists(key) || this.cache.tilemap.exists(key),
          )
        }

        create() {
          try {
            this.runWorldCreate()
          } catch (err) {
            logger.warn("world2d_scene_create_failed", { reason: String(err) })
            deps.onSceneCreateFailed()
          }
        }

        applyTextureFilters() {
          ensurePlaceholderTextures(this.textures)
          for (const tileset of deps.mapJson.tilesets) {
            if (!this.textures.exists(tileset.name)) {
              const slice = tilesetSliceSize({
                tileWidth: tileset.tilewidth,
                tileHeight: tileset.tileheight,
                tileMargin: tileset.margin,
                tileSpacing: tileset.spacing,
              })
              ensureNamedPlaceholder(this.textures, tileset.name, slice.tileWidth, slice.tileHeight, "tile")
              logger.warn("world2d_tileset_placeholder", { key: tileset.name })
            }
            if (!this.textures.exists(tileset.name)) continue
            this.textures.get(tileset.name).setFilter(Phaser.Textures.FilterMode.LINEAR)
          }
          const crispKeys = [
            PLAYER_IDLE_TEXTURE,
            PLAYER_WALK_TEXTURE,
            ...Object.keys(getSpritesV1Textures()).flatMap((character) => [
              `${character}-walk`,
              `${character}-idle`,
            ]),
            ...authoredWorldTextureKeys(),
          ]
          for (const key of crispKeys) {
            if (!this.textures.exists(key)) {
              ensureNamedPlaceholder(this.textures, key, 64, 96, "actor")
              logger.warn("world2d_sprite_placeholder", { key })
            }
            if (!this.textures.exists(key)) continue
            const sliced = ensureSpritesheetFrames(this.textures, key)
            if (sliced.warning) logger.warn(sliced.warning, { key })
            this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
          }
        }

        paintPlaceholderGround() {
          const tile = ensureTextureOrPlaceholder(this.textures, "world2d-placeholder-tile")
          for (let row = 0; row < deps.mapContract.rows; row++) {
            for (let col = 0; col < deps.mapContract.cols; col++) {
              const image = this.add.image(
                col * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
                row * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
                tile,
              )
              image.setDisplaySize(LOGICAL_TILE_PX, LOGICAL_TILE_PX)
              image.setDepth(0)
            }
          }
        }

        paintMapLayers() {
          if (!this.cache.tilemap.exists("region-map")) {
            logger.warn("world2d_tilemap_missing", { regionId: deps.region.regionId })
            this.paintPlaceholderGround()
            return
          }
          const map = this.make.tilemap({ key: "region-map" })
          const tilesets = map.tilesets
            .map((ts) => {
              const slice = tilesetSliceSize(ts)
              return map.addTilesetImage(ts.name, ts.name, slice.tileWidth, slice.tileHeight, slice.tileMargin, slice.tileSpacing)
            })
            .filter((t): t is Phaser.Tilemaps.Tileset => t !== null)
          if (!tilesets.length) {
            logger.warn("world2d_tilesets_unbound", { regionId: deps.region.regionId })
            this.paintPlaceholderGround()
            return
          }

          for (const layerInfo of deps.mapContract.visualLayers) {
            if (map.getLayerIndex(layerInfo.name) === null) continue
            if ((YSORT_TILE_LAYERS as readonly string[]).includes(layerInfo.name)) continue
            const layer = map.createLayer(layerInfo.name, tilesets, 0, 0)
            if (!layer) continue
            layer.setScale(deps.mapContract.layerScale)
            if (layerInfo.band === "ground") layer.setDepth(0)
            else if (layerInfo.band === "decor") {
              // The dusk rectangle is depth 2.5, but with desktop zoom it only
              // covers the lower-right of the view. Decor (Harbor building
              // fronts) sits at depth 1, so the uncovered part stayed unwashed.
              // Draw decor above that rectangle and wash the layer itself.
              layer.setDepth(3)
              applyMoodWash(layer)
            }
            else if (layerInfo.band === "above") {
              layer.setDepth(ABOVE_DEPTH)
              applyMoodWash(layer)
            }
            this.paintedLayers.set(layerInfo.name, layer)
          }

          this.paintYSortedFootprints(map, tilesets)

          this.animatedCells = collectAnimatedTileCells(deps.mapJson).map((cell) => ({
            ...cell,
            current: animatedGidAt(cell.frames, 0),
          }))

          const collisionIndex = map.getLayerIndex("collision")
          if (collisionIndex !== null) {
            const collisionLayer = map.createLayer("collision", tilesets, 0, 0)
            collisionLayer?.setScale(deps.mapContract.layerScale).setVisible(false).setAlpha(0).setDepth(2)
            collisionLayer?.setCollisionByExclusion([-1, 0])
            if (collisionLayer) {
              this.physics.add.collider(this.playerHandle.sprite, collisionLayer)
            }
          }
        }

        buildArcadeColliders() {
          this.collisionGroup = this.physics.add.staticGroup()
          const rects = mergeBlockedRects(deps.collision)
          for (const rect of rects) {
            const body = this.add.rectangle(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
              rect.width,
              rect.height,
              0x000000,
              0,
            )
            this.physics.add.existing(body, true)
            this.collisionGroup.add(body)
          }
          this.physics.add.collider(this.playerHandle.sprite, this.collisionGroup)
        }

        placeDoors() {
          for (const door of deps.doors) {
            const texture = door.kind === "travel" ? TRAVEL_TEXTURE : DOOR_TEXTURE
            const img = this.markerPool?.acquire() ?? this.add.image(0, 0, texture)
            img
              .setTexture(texture)
              .setPosition(door.x + door.width / 2, door.y + door.height)
              .setOrigin(0.5, 1)
              .setScale(0.5)
              .setDepth(door.y + door.height)
            applyMoodWash(img)
            img.setData("doorId", door.id)
          }
        }

        paintYSortedFootprints(
          map: Phaser.Tilemaps.Tilemap,
          tilesets: Phaser.Tilemaps.Tileset[],
        ) {
          void map
          const cols = deps.mapContract.cols
          const rows = deps.mapContract.rows
          const frameName = (tilesetName: string, frameIndex: number, tilePx: number, columns: number) => {
            const texture = this.textures.get(tilesetName)
            const key = `tile-${frameIndex}`
            if (!texture.has(key)) {
              const frameCol = frameIndex % columns
              const frameRow = Math.floor(frameIndex / columns)
              texture.add(key, 0, frameCol * tilePx, frameRow * tilePx, tilePx, tilePx)
            }
            return key
          }
          for (const layerName of YSORT_TILE_LAYERS) {
            const source = deps.mapJson.layers.find((entry) => entry.name === layerName)
            if (!source?.data) continue
            for (let row = 0; row < rows; row++) {
              for (let col = 0; col < cols; col++) {
                const gid = source.data[row * cols + col] ?? 0
                if (!gid) continue
                const resolved = resolveEmbeddedTilesetFrame(deps.mapJson, gid)
                if (!resolved) continue
                const tileset = tilesets.find((entry) => entry.name === resolved.tileset)
                const mapTileset = deps.mapJson.tilesets.find((entry) => entry.name === resolved.tileset)
                if (!tileset || !mapTileset) continue
                const columns = Math.max(1, mapTileset.columns ?? 1)
                const image = this.add.image(
                  col * LOGICAL_TILE_PX,
                  row * LOGICAL_TILE_PX,
                  tileset.name,
                  frameName(resolved.tileset, resolved.frame, resolved.width, columns),
                )
                image.setOrigin(0, 0)
                image.setScale(deps.mapContract.layerScale)
                image.setDepth(tileFeetDepth(row))
                applyMoodWash(image)
              }
            }
          }
        }

        tickWaterAnimation(delta: number) {
          if (!this.animatedCells.length) return
          this.animElapsed += delta
          for (const cell of this.animatedCells) {
            const gid = animatedGidAt(cell.frames, this.animElapsed)
            if (gid === cell.current) continue
            const layer = this.paintedLayers.get(cell.layerName)
            layer?.putTileAt(gid, cell.col, cell.row)
            cell.current = gid
          }
        }

        spawnFallbackNpcs() {
          createSpritesV1Animations(this.anims)
          createAuthoredWorldCharacterAnimations(this.anims)
          createExploreWorldSpriteAnimations(this as unknown as Parameters<typeof createExploreWorldSpriteAnimations>[0])
          createNpcAnimations(this.anims)
          createCreatureAnimations(this.anims)
          this.reconcileFallbackNpcs()
          this.storyMemory = deps.getStoryMemory()
          this.worldClock = readWorldClock(
            this.storyMemory && typeof this.storyMemory === "object"
              ? (this.storyMemory as Record<string, unknown>)
              : undefined,
          )
          if (deps.optional.spawnNpcs) {
            // Host actors already own textured NPC sprites. Passing only npcActors
            // keeps the NPC stream's wander/schedule updates and skips textureless
            // add.sprite calls that would duplicate or ghost the cast.
            this.npcHandle = deps.optional.spawnNpcs(
              { npcActors: this.npcActors },
              deps.mapJson,
              deps.mapContract.objects.raw,
            )
          }
        }

        currentActorSnapshots(): ActorMarkerSnapshot[] {
          return [...this.npcActors.values()].map((actor) => actor.snapshot)
        }

        destroyNpcActor(npcId: string) {
          const actor = this.npcActors.get(npcId)
          if (!actor) return
          actor.pin?.destroy()
          actor.zone.destroy()
          actor.sprite.destroy()
          this.npcActors.delete(npcId)
        }

        placeQuestPin(actor: {
          snapshot: ActorMarkerSnapshot
          sprite: Phaser.GameObjects.Sprite
          pin: Phaser.GameObjects.Image | null
        }) {
          actor.pin?.destroy()
          actor.pin = null
          const pinKind = actor.snapshot.pinKind
          if (!pinKind) return
          actor.pin = this.add
            .image(actor.snapshot.x, actor.snapshot.y - 52, WORLD_UI_ATLAS_KEY, questMarkerFrame(pinKind))
            .setScale(0.5)
            .setOrigin(0.5, 1)
            .setDepth(actor.sprite.y + 1)
          applyMoodWash(actor.pin)
        }

        createNpcActor(snapshot: ActorMarkerSnapshot) {
          if (!sceneActorFactoryReady(this)) return
          const facing = npcFacingToWalkDirection(snapshot.facing)
          const authored = spawnAuthoredWorldNpc(
            this as unknown as Parameters<typeof spawnAuthoredWorldNpc>[0],
            snapshot.npcId,
            snapshot.x,
            snapshot.y,
            facing,
          )
          const character = authored ? null : spritesV1CharacterForNpc(snapshot.npcId)
          const exploreSprite =
            authored || character
              ? null
              : spawnExploreWorldNpc(
                  this as unknown as Parameters<typeof spawnExploreWorldNpc>[0],
                  snapshot.npcId,
                  snapshot.x,
                  snapshot.y,
                  facing,
                )
          const fallbackTexture = ensureTextureOrPlaceholder(
            this.textures,
            character ? `${character}-walk` : "explore-npc-neutral-humanoid-idle",
          )
          const sprite =
            (authored as Phaser.GameObjects.Sprite | null) ??
            (exploreSprite as Phaser.GameObjects.Sprite | null) ??
            this.add.sprite(snapshot.x, snapshot.y, fallbackTexture, 0)
          if (!authored && !exploreSprite) {
            sprite.setScale(0.5)
            sprite.setOrigin(0.5, 1)
            sprite.setDepth(sprite.y)
            const idleKey = character ? spritesV1IdleAnimKey(character, facing) : null
            if (idleKey && this.anims.exists(idleKey)) sprite.anims.play(idleKey)
          }
          const hit = worldUiHitAreaLogicalPx("talk-bubble")
          const zone = this.add.zone(snapshot.x, snapshot.y - 12, hit.width, hit.height)
          zone.setInteractive({ useHandCursor: true })
          zone.on("pointerup", () => {
            deps.setNearHotspot(snapshot.hotspotId)
            deps.requestInteract()
          })
          const actor = { snapshot, sprite, pin: null as Phaser.GameObjects.Image | null, zone }
          this.placeQuestPin(actor)
          this.npcActors.set(snapshot.npcId, actor)
        }

        updateNpcActor(snapshot: ActorMarkerSnapshot) {
          const actor = this.npcActors.get(snapshot.npcId)
          if (!actor) {
            this.createNpcActor(snapshot)
            return
          }
          const stepped =
            actor.snapshot.x !== snapshot.x || actor.snapshot.y !== snapshot.y
          const moved =
            stepped ||
            actor.snapshot.facing !== snapshot.facing ||
            actor.snapshot.hotspotId !== snapshot.hotspotId
          actor.snapshot = snapshot
          if (moved) {
            actor.sprite.setPosition(snapshot.x, snapshot.y)
            actor.sprite.setDepth(snapshot.y)
            actor.zone.setPosition(snapshot.x, snapshot.y - 12)
            const facing = npcFacingToWalkDirection(snapshot.facing)
            this.playNpcMotion(actor.sprite, snapshot.npcId, stepped, facing)
          } else if (authoredWorldCharacter(snapshot.npcId)) {
            playAuthoredWorldNpcAnim(
              actor.sprite,
              snapshot.npcId,
              "idle",
              npcFacingToWalkDirection(snapshot.facing),
            )
          }
          this.placeQuestPin(actor)
        }

        playNpcMotion(
          sprite: Phaser.GameObjects.Sprite,
          npcId: string,
          moving: boolean,
          facing: ReturnType<typeof npcFacingToWalkDirection>,
        ) {
          if (authoredWorldCharacter(npcId)) {
            sprite.setFlipX(false)
            playAuthoredWorldNpcAnim(sprite, npcId, moving ? "walk" : "idle", facing)
            return
          }
          const character = spritesV1CharacterForNpc(npcId)
          if (character) {
            sprite.setFlipX(false)
            const key = moving ? spritesV1WalkAnimKey(character, facing) : spritesV1IdleAnimKey(character, facing)
            if (this.anims.exists(key)) sprite.anims.play(key, true)
            return
          }
          playExploreWorldNpcAnim(sprite, npcId, moving ? "walk" : "idle", facing)
        }

        syncNpcMotionAnims() {
          const rawActors = this.npcHandle?.actors
          const movers =
            typeof rawActors === "function"
              ? rawActors()
              : Array.isArray(rawActors)
                ? rawActors.map((a) => ({
                    npcId: a.npcId,
                    facing: a.state.facing,
                    moving: a.state.mode === "walk",
                  }))
                : []
          for (const mover of movers) {
            const actor = this.npcActors.get(mover.npcId)
            if (!actor) continue
            this.playNpcMotion(
              actor.sprite,
              mover.npcId,
              mover.moving,
              npcFacingToWalkDirection(mover.facing),
            )
          }
        }

        syncNpcFeet() {
          this.npcFeet = [...this.npcActors.values()].map((actor) => ({
            sprite: actor.sprite,
            npcId: actor.snapshot.npcId,
            hotspotId: actor.snapshot.hotspotId,
          }))
        }

        reconcileFallbackNpcs() {
          if (!sceneActorFactoryReady(this)) return
          const interiorId = interiorMapIdRef.current
          const mapNpcs = interiorId
            ? deps.mapContract.objects.npcs
            : npcsFromMapObjects(deps.region.regionId)
          const desired =
            mapNpcs.length > 0
              ? desiredActorMarkersFromMap(
                  visibleMapNpcs(
                    mapNpcs,
                    deps.getVisibleNpcSpawns(),
                    deps.hubScene.npcSpawns.map((spawn) => spawn.npcId),
                  ),
                  deps.getStoryMemory()?.explore,
                )
              : desiredActorMarkers(
                  deps.getVisibleNpcSpawns(),
                  deps.getStoryMemory()?.explore,
                  deps.hubChunk.chunkX,
                  deps.hubChunk.chunkY,
                )
          const plan = planActorMarkerSync(this.currentActorSnapshots(), desired)
          if (!plan.add.length && !plan.remove.length && !plan.update.length) {
            this.syncNpcFeet()
            return
          }
          for (const npcId of plan.remove) this.destroyNpcActor(npcId)
          for (const snapshot of plan.add) this.createNpcActor(snapshot)
          for (const snapshot of plan.update) this.updateNpcActor(snapshot)
          this.syncNpcFeet()
        }

        runWorldCreate() {
          const worldW = deps.mapContract.worldWidth
          const worldH = deps.mapContract.worldHeight
          this.physics.world.setBounds(0, 0, worldW, worldH)

          const start = interiorMapIdRef.current
            ? (() => {
                const entry =
                  findSpawnPoint(deps.mapContract.objects.spawns, pendingSpawnKeyRef.current) ??
                  findSpawnPoint(deps.mapContract.objects.spawns, "entry") ??
                  findSpawnPoint(deps.mapContract.objects.spawns, "default")
                if (entry && typeof entry.tileX === "number" && typeof entry.tileY === "number") {
                  return tileCenterPx(entry.tileX, entry.tileY)
                }
                return spawnPixels(deps.region, deps.mapContract, deps.spawn)
              })()
            : spawnPixels(deps.region, deps.mapContract, deps.spawn)
          this.playerHandle = createPlayer(this, deps.mapJson, {
            x: start.x,
            y: start.y,
            facing: deps.spawn.facing ?? "down",
          })
          this.lastSafeFeet = { x: start.x, y: start.y }

          this.applyTextureFilters()
          ensureMoodWashPipeline(Phaser, this.game)
          ensureFigureMoonPipeline(Phaser, this.game)
          this.paintMapLayers()
          setTimeOfDayTint(this, deps.getTimeOfDay())
          syncMoodWash(this.game, deps.getTimeOfDay())
          deps.setLoadProgress(1)
          this.buildArcadeColliders()
          this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, () => {
            this.clampPlayerToArcadeGrid()
          })
          this.placeDoors()
          this.spawnFallbackNpcs()
          const onActorsChanged = () => this.reconcileFallbackNpcs()
          window.addEventListener(WORLD2D_ACTORS_CHANGED_EVENT, onActorsChanged)
          const stopActorSync = () => {
            window.removeEventListener(WORLD2D_ACTORS_CHANGED_EVENT, onActorsChanged)
          }
          this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopActorSync)
          this.events.once(Phaser.Scenes.Events.DESTROY, stopActorSync)

          this.markerPool = new ObjectPool(() =>
            this.add.image(0, 0, DOOR_TEXTURE).setVisible(false).setActive(false),
          4)

          this.input.addPointer(1)
          this.cursors = this.input.keyboard!.createCursorKeys()
          this.wasd = this.input.keyboard!.addKeys("W,A,S,D,E") as Record<string, Phaser.Input.Keyboard.Key>
          this.shiftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)

          if (deps.optional.createInteractions) {
            const dmHandlers = createWorld2dDmHandlers({
              dmCtx: {
                sessionId: props.sessionId,
                clientTurn: 0,
                scene: deps.hubScene,
                exploreState: parseExploreState(deps.getStoryMemory()?.explore),
              },
              submit: async (payload, hint) => {
                await props.onSubmitExploreTurn(payload, hint)
              },
              mapId: interiorMapIdRef.current ?? deps.region.regionId,
              memory: deps.getStoryMemory(),
              scenes: indexExploreScenesByCanonicalId(props.exploreScenesByLocationId),
            })
            this.interactHandle = deps.optional.createInteractions(this, deps.mapContract.objects.raw, {
              onTalk: async (ctx: NpcTalkContext) => {
                setDialogueRef.current(ctx)
                setSignTextRef.current(null)
                window.dispatchEvent(new Event("eldoria-world2d-talk"))
                deps.setNearHotspot(ctx.hotspotId ?? ctx.npc_id)
                await dmHandlers.onTalk(ctx)
              },
              onDoor: (door: {
                target_map: string
                target_spawn: string
                locked: boolean
                label: string
                hotspotId?: string
              }) => {
                const match =
                  deps.doors.find((row) => row.label === door.label || row.id === door.hotspotId) ??
                  ({
                    kind: "door",
                    id: door.hotspotId ?? door.label,
                    x: 0,
                    y: 0,
                    width: LOGICAL_TILE_PX,
                    height: LOGICAL_TILE_PX,
                    targetMap: door.target_map,
                    targetSpawn: door.target_spawn || "default",
                    locked: door.locked,
                    label: door.label,
                  } satisfies WorldDoor)
                const target = match.targetMap || door.target_map
                playWorld2dInteractSfx("door-open")
                this.openDoor({ ...match, targetMap: target, locked: door.locked || match.locked })
              },
              onTravel: (travel: { target_map: string; target_spawn: string; label: string; hotspotId?: string }) => {
                const match =
                  deps.doors.find(
                    (row) =>
                      row.kind === "travel" &&
                      (row.label === travel.label || row.id === travel.hotspotId || row.targetMap === travel.target_map),
                  ) ??
                  ({
                    kind: "travel",
                    id: travel.hotspotId ?? travel.label,
                    x: 0,
                    y: 0,
                    width: LOGICAL_TILE_PX,
                    height: LOGICAL_TILE_PX,
                    targetMap: travel.target_map,
                    targetSpawn: travel.target_spawn || "default",
                    locked: false,
                    label: travel.label,
                    hotspotId: travel.hotspotId,
                  } as WorldDoor)
                const target = match.targetMap || travel.target_map
                const loadsMap =
                  Boolean(sliceRegionFromTargetMap(target)) || isWorld2dInteriorMapId(target)
                if (loadsMap) this.beginTransition({ ...match, targetMap: target })
                else void dmHandlers.onTravel(travel)
              },
              onSign: (text: string) => {
                setSignTextRef.current(text)
                setDialogueRef.current(null)
                window.dispatchEvent(new Event("eldoria-world2d-talk"))
              },
              onChest: async (loot: { loot_id: string; once?: boolean; chestId?: string } | string) => {
                const opened = await dmHandlers.onChest(loot)
                if (opened) playWorld2dInteractSfx("chest-open")
                return opened
              },
              onHotspot: (id: string) => {
                deps.setNearHotspot(id)
                deps.requestInteract()
              },
              storyMemory: deps.getStoryMemory(),
              mapId: interiorMapIdRef.current ?? deps.region.regionId,
              locationId: deps.hubScene.locationId,
              mobile:
                typeof window !== "undefined" &&
                (window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 390),
            })
          }
          if (deps.optional.startAmbient) {
            this.ambientHandle = deps.optional.startAmbient(this, deps.mapJson, deps.mapContract.objects.raw)
          }
          if (deps.optional.createAudio) {
            deps.optional.createAudio(this)
          }

          const cam = this.cameras.main
          cam.setBounds(0, 0, worldW, worldH)
          cam.setRoundPixels(true)
          const canvas = this.game.canvas
          applyWorldCanvas(this.game, canvas.clientWidth || this.scale.width, canvas.clientHeight || this.scale.height)
          this.applyCameraZoom()
          resizeTimeOfDayTint(this)
          this.camScroll = clampCameraScroll(
            this.playerHandle.sprite.x - cam.width / cam.zoom / 2,
            this.playerHandle.sprite.y - cam.height / cam.zoom / 2,
            cam.width,
            cam.height,
            worldW,
            worldH,
            cam.zoom,
          )
          {
            const ps = phaserScrollForBacking(cam, this.game.canvas, this.camScroll.scrollX, this.camScroll.scrollY)
            cam.setScroll(ps.x, ps.y)
          }

          this.scale.on(Phaser.Scale.Events.RESIZE, () => {
            const canvas = this.game.canvas
            const cssWidth = canvas?.clientWidth || this.scale.width
            const cssHeight = canvas?.clientHeight || this.scale.height
            applyWorldCanvas(this.game, cssWidth, cssHeight)
            deps.setBaseZoom(cameraZoomForViewport(cssWidth))
            this.applyCameraZoom()
            resizeTimeOfDayTint(this)
          })

          this.input.on(
            "wheel",
            (
              _pointer: Phaser.Input.Pointer,
              _currentlyOver: Phaser.GameObjects.GameObject[],
              _dx: number,
              dy: number,
              _dz: number,
              event?: WheelEvent,
            ) => {
              event?.preventDefault()
              const dir = dy > 0 ? -1 : 1
              this.userZoomMult = clampCameraUserZoomMultiplier(this.userZoomMult + dir * WHEEL_ZOOM_STEP)
              this.applyCameraZoom()
            },
          )

          this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
            this.tapPointerId = pointer.id
            this.tapStartX = pointer.x
            this.tapStartY = pointer.y
            this.tapCancelled = false
          })
          this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
            if (this.tapPointerId === null || this.tapCancelled) return
            if (Math.hypot(pointer.x - this.tapStartX, pointer.y - this.tapStartY) > TAP_MOVE_CANCEL_PX) {
              this.tapCancelled = true
            }
          })
          this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
            if (this.tapPointerId === pointer.id && !this.tapCancelled) {
              deps.input.setTapTarget({ x: pointer.worldX, y: pointer.worldY })
            }
            this.tapPointerId = null
          })
          deps.noteSceneReady()
        }

        currentPersistPos(): World2dPersistedPosition {
          const tile = feetTile(this.playerHandle.sprite.x, this.playerHandle.sprite.y)
          return {
            regionId: deps.region.regionId,
            tileX: tile.col,
            tileY: tile.row,
            facing: this.playerHandle.getFacing(),
          }
        }

        clampPlayerToArcadeGrid() {
          const sprite = this.playerHandle?.sprite
          if (!sprite) return
          const clamped = clampFeetMove(deps.collision, this.lastSafeFeet, {
            x: sprite.x,
            y: sprite.y,
          })
          if (clamped.x !== sprite.x || clamped.y !== sprite.y) {
            sprite.setPosition(clamped.x, clamped.y)
            sprite.body?.updateFromGameObject()
            if (clamped.blockedX) sprite.setVelocityX(0)
            if (clamped.blockedY) sprite.setVelocityY(0)
          }
          if (!feetStepBlocked(deps.collision, sprite.x, sprite.y)) {
            this.lastSafeFeet = { x: sprite.x, y: sprite.y }
            return
          }
          const rescued = unstickFeet(deps.collision, sprite.x, sprite.y)
          sprite.setPosition(rescued.x, rescued.y)
          sprite.body?.updateFromGameObject()
          if (!feetStepBlocked(deps.collision, rescued.x, rescued.y)) {
            this.lastSafeFeet = { x: rescued.x, y: rescued.y }
            return
          }
          sprite.setPosition(this.lastSafeFeet.x, this.lastSafeFeet.y)
          sprite.body?.updateFromGameObject()
          sprite.setVelocity(0, 0)
        }

        openDoor(door: WorldDoor) {
          if (door.kind === "travel" || door.targetMap) {
            this.beginTransition(door)
            return
          }
          deps.setNearHotspot(door.id)
          deps.requestInteract()
        }

        beginTransition(door: WorldDoor) {
          if (this.fading || door.locked) return
          const plan = planDoorTransition(door)
          if (!plan) return
          deps.persistNow(this.currentPersistPos())
          this.fading = true
          deps.freezeWorld2dSceneCover()
          deps.onDoorTravel(door)
        }

        readKeyboard() {
          const active = document.activeElement
          syncWorld2dKeyboardCapture(this.input.keyboard, active)
          deps.input.setKeyboard(
            keyboardFromHeldKeys(
              {
                left: Boolean(this.cursors.left?.isDown || this.wasd.A?.isDown),
                right: Boolean(this.cursors.right?.isDown || this.wasd.D?.isDown),
                up: Boolean(this.cursors.up?.isDown || this.wasd.W?.isDown),
                down: Boolean(this.cursors.down?.isDown || this.wasd.S?.isDown),
                interact: Boolean(this.wasd.E && Phaser.Input.Keyboard.JustDown(this.wasd.E)),
                run: Boolean(this.shiftKey?.isDown),
              },
              active,
            ),
          )
        }

        update(_time: number, delta: number) {
          deps.fpsRef.current = this.game.loop.actualFps
          this.readKeyboard()
          deps.input.setJoystick(deps.joystickRef.current)
          const snap = deps.input.snapshot()

          if (snap.interactPressed && deps.input.consumeInteract()) {
            deps.persistNow(this.currentPersistPos())
            const tile = feetTile(this.playerHandle.sprite.x, this.playerHandle.sprite.y)
            const door = findDoorForInteract(
              deps.doors,
              tile.col,
              tile.row,
              this.playerHandle.sprite.x,
              this.playerHandle.sprite.y,
            )
            const near = this.interactHandle?.nearest?.()
            if (near) this.interactHandle?.trigger()
            else if (door) this.openDoor(door)
            else deps.requestInteract()
          }

          const tap = deps.input.consumeTapTarget()
          if (tap) {
            const goalCol = Math.floor(tap.x / LOGICAL_TILE_PX)
            const goalRow = Math.floor(tap.y / LOGICAL_TILE_PX)
            const startTile = feetTile(this.playerHandle.sprite.x, this.playerHandle.sprite.y)
            const startCol = startTile.col
            const startRow = startTile.row
            const goal = nearestWalkableTile(deps.collision, { col: goalCol, row: goalRow })
            this.path = goal
              ? findPath(deps.collision, { col: startCol, row: startRow }, goal)
              : []
          }

          let desired = snap.vector
          if (desired.x !== 0 || desired.y !== 0) {
            this.path = []
          } else if (this.path.length > 1) {
            const next = this.path[1]!
            const target = tileCenterPx(next.col, next.row)
            const steer = pathSteerVector(
              { x: this.playerHandle.sprite.x, y: this.playerHandle.sprite.y },
              target,
            )
            if (steer.x === 0 && steer.y === 0) this.path.shift()
            else desired = steer
          }

          this.playerHandle.setInput(desired)
          this.playerHandle.setRunning(Boolean(this.shiftKey?.isDown))
          this.playerHandle.update(delta)
          this.tickWaterAnimation(delta)

          sortActorsByDepth(this.npcFeet.map((entry) => entry.sprite))
          if (this.playerHandle?.sprite) this.playerHandle.sprite.setDepth(this.playerHandle.sprite.y)
          setTimeOfDayTint(this, deps.getTimeOfDay())
          syncMoodWash(this.game, deps.getTimeOfDay())
          for (const child of this.children.list) {
            const obj = child as Phaser.GameObjects.GameObject & {
              texture?: { key?: string }
              pipeline?: { name?: string }
              depth: number
            }
            const fog = obj.texture?.key === "world2d-overlay-fog" || (obj.type === "TileSprite" && Math.round(obj.depth) === 40)
            const marker = obj.texture?.key === "slice-markers"
            if ((fog || marker) && obj.pipeline?.name !== WORLD2D_MOOD_WASH_PIPELINE) {
              applyMoodWash(obj as { setPipeline?: (name: string) => unknown })
            }
          }
          const moonAlpha = syncFigureMoon(this.game, this.children.list as Array<{ texture?: { key?: string }; alpha?: number; visible?: boolean }>)
          this.syncContactShadows(moonAlpha)
          this.syncGroundFloor(moonAlpha)
          this.syncFigureCamera(moonAlpha)
          const moonFigures: Array<{ setPipeline?: (name: string) => unknown; pipeline?: { name?: string } } | undefined> = [
            this.playerHandle?.sprite as { setPipeline?: (name: string) => unknown; pipeline?: { name?: string } } | undefined,
            ...this.npcFeet.map((entry) => entry.sprite as unknown as { setPipeline?: (name: string) => unknown; pipeline?: { name?: string } }),
          ]
          for (const figure of moonFigures) {
            if (figure && figure.pipeline?.name !== WORLD2D_FIGURE_MOON_PIPELINE) {
              applyFigureMoon(figure)
            }
          }
          this.storyMemory = deps.getStoryMemory()
          this.worldClock = readWorldClock(
            this.storyMemory && typeof this.storyMemory === "object"
              ? (this.storyMemory as Record<string, unknown>)
              : undefined,
          )
          this.npcHandle?.update(delta, this.playerHandle.sprite)
          this.syncNpcMotionAnims()
          this.interactHandle?.update(this.playerHandle.sprite)
          const prompt = this.interactHandle?.prompt?.()
          if (prompt?.visible) setPromptVerbRef.current(prompt.verb as PromptVerb)
          this.ambientHandle?.update(delta, this.playerHandle.sprite)
          const registry = interactRegistryRef.current
          registry.clear()
          for (const actor of this.npcActors.values()) {
            registry.register({
              id: `npc:${actor.snapshot.npcId}`,
              kind: "talk",
              prompt: "Talk",
              x: actor.sprite.x,
              y: actor.sprite.y,
              payload: actor.snapshot.hotspotId,
            })
          }
          for (const door of deps.doors) {
            registry.register({
              id: `door:${door.id}`,
              kind: "open",
              prompt: "Open",
              x: door.x + door.width / 2,
              y: door.y + door.height,
              payload: door.id,
            })
          }
          for (const hotspot of deps.mapContract.objects.hotspots) {
            registry.register({
              id: `hotspot:${hotspot.hotspotId}`,
              kind: "use",
              prompt: "Use",
              x: hotspot.tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
              y: hotspot.tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
              payload: hotspot.hotspotId,
            })
          }
          const nearest = registry.nearest({
            x: this.playerHandle.sprite.x,
            y: this.playerHandle.sprite.y,
          })
          nearestInteractRef.current = nearest
            ? { kind: nearest.kind, payload: nearest.payload }
            : null
          const nextPrompt = nearest?.prompt ?? null
          if (nextPrompt !== interactPromptRef.current) {
            interactPromptRef.current = nextPrompt
            setInteractPrompt(nextPrompt)
          }

          const cam = this.cameras.main
          const zoom = cam.zoom
          this.camScroll = followCameraWithDeadzone({
            scrollX: this.camScroll.scrollX,
            scrollY: this.camScroll.scrollY,
            targetX: this.playerHandle.sprite.x,
            targetY: this.playerHandle.sprite.y,
            viewCssWidth: cam.width,
            viewCssHeight: cam.height,
            mapWidth: deps.mapContract.worldWidth,
            mapHeight: deps.mapContract.worldHeight,
            zoom,
          })
          {
            const ps = phaserScrollForBacking(cam, this.game.canvas, this.camScroll.scrollX, this.camScroll.scrollY)
            cam.setScroll(ps.x, ps.y)
          }

          const tile = feetTile(this.playerHandle.sprite.x, this.playerHandle.sprite.y)
          const col = tile.col
          const row = tile.row
          const velocity = this.playerHandle.getVelocity()
          const moving = Math.hypot(velocity.x, velocity.y) > 8
          deps.persistNote(this.currentPersistPos(), moving)

          let closest: string | null = null
          let closestD = 999
          const mapHotspots = deps.mapContract.objects.hotspots
          if (mapHotspots.length > 0) {
            for (const hs of mapHotspots) {
              const d = Math.abs(hs.tileX - col) + Math.abs(hs.tileY - row)
              if (d <= 1.5 && d < closestD) {
                closestD = d
                closest = hs.hotspotId
              }
            }
          } else {
            for (const hs of deps.region.hotspots) {
              if (hs.locationId !== deps.hubScene.locationId) continue
              const d = Math.abs(hs.standTileX - col) + Math.abs(hs.standTileY - row)
              if (d <= 1.5 && d < closestD) {
                closestD = d
                closest = hs.hotspotId
              }
            }
          }
          for (const door of deps.doors) {
            if (door.kind !== "door") continue
            const standX = door.standTileX ?? door.tileX
            const standY = door.standTileY ?? door.tileY
            if (standX === col && standY === row) {
              closest = door.id
              closestD = 0
            }
          }
          const interactNear = this.interactHandle?.nearest?.()
          if (interactNear) {
            closest =
              interactNear.hotspotId ??
              interactNear.npcId ??
              interactNear.id ??
              closest
          }
          deps.setNearHotspot(closest)

          if (this.warpCooldown <= 0) {
            const door =
              deps.doors.find((candidate) => {
                if (candidate.kind !== "travel" || !candidate.targetMap) return false
                if (candidate.tileX === col && candidate.tileY === row) return true
                return findDoorAt([candidate], this.playerHandle.sprite.x, this.playerHandle.sprite.y, 8) !== null
              }) ?? null
            // Spawn keys can land on the return warp. Arm travel only after leaving that tile.
            if (!door) this.warpArmed = true
            else if (this.warpArmed && !door.locked) {
              this.beginTransition(door)
              this.warpCooldown = 1800
            }
          } else {
            this.warpCooldown -= delta
          }
        }
      }

      phaserGame = new Phaser.Game({
        type: Phaser.AUTO,
        parent: el,
        backgroundColor: "#1a1f28",
        banner: false,
        scale: {
          mode: Phaser.Scale.RESIZE,
          width: initialSize.width,
          height: initialSize.height,
          autoRound: true,
        },
        physics: {
          default: "arcade",
          arcade: { gravity: { x: 0, y: 0 }, debug: false },
        },
        render: { pixelArt: false, roundPixels: true, antialias: true, preserveDrawingBuffer: true },
        fps: { target: 60, min: 30 },
        scene: WorldScene,
        audio: { noAudio: false },
      })

      if (!shouldAcceptWorld2dBoot({ destroyed, bootId, guard: bootGuard })) {
        phaserGame.destroy(true)
        return
      }
      gameRef.current?.destroy(true)
      gameRef.current = phaserGame
      bootCountRef.current += 1
      const releaseCoverWhenScenePainted = () => {
        if (!sceneReadyForCover) return
        const canvas = phaserGame?.canvas ?? null
        if (!canvasShowsWorld2dScene(canvas)) return
        markTravelPhase("first-frame")
        releaseWorld2dSceneCover()
        phaserGame?.events.off(Phaser.Core.Events.POST_RENDER, releaseCoverWhenScenePainted)
      }
      phaserGame.events.on(Phaser.Core.Events.POST_RENDER, releaseCoverWhenScenePainted)
      applyWorldCanvas(phaserGame, initialSize.width, initialSize.height)
      const unbindTypingGuard = bindWorld2dTypingGuard(() => phaserGame?.input.keyboard ?? null)

      const onVisibility = () => {
        if (!phaserGame) return
        if (document.hidden) {
          const scene = phaserGame.scene.getScene("WorldScene") as
            | { currentPersistPos?: () => World2dPersistedPosition }
            | undefined
          const pos = scene?.currentPersistPos?.()
          if (pos) persistNowRef.current(pos)
          phaserGame.loop.sleep()
        } else phaserGame.loop.wake()
      }
      document.addEventListener("visibilitychange", onVisibility)

      const ro = new ResizeObserver(() => {
        const next = measureParentSize(el)
        phaserGame?.scale.resize(next.width, next.height)
        zoomState.base = cameraZoomForViewport(next.width)
        if (phaserGame) applyWorldCanvas(phaserGame, next.width, next.height)
      })
      ro.observe(el)

      const fpsTimer = window.setInterval(() => {
        setFps(Math.round(fpsRef.current * 10) / 10)
      }, 250)

      ;(window as unknown as { __ELDORIA_WORLD2D__?: unknown }).__ELDORIA_WORLD2D__ = {
        getFps: () => fpsRef.current,
        getGame: () => gameRef.current,
        getPlayer: () => {
          const scene = gameRef.current?.scene.getScene("WorldScene") as
            | { playerHandle?: { sprite: { x: number; y: number }; getFacing: () => string } }
            | undefined
          const sprite = scene?.playerHandle?.sprite
          if (!sprite) return null
          const tile = feetTile(sprite.x, sprite.y)
          return {
            x: sprite.x,
            y: sprite.y,
            tileX: tile.col,
            tileY: tile.row,
            facing: scene?.playerHandle?.getFacing() ?? null,
            regionId: region.regionId,
          }
        },
        getBootCount: () => bootCountRef.current,
        getNearHotspot: () => nearHotspotRef.current,
        getPersistSaveCount: () => persistSaveCountRef.current,
        getHubLocationId: () => hubSceneRef.current?.locationId ?? null,
        getInteractRegistry: () => interactRegistryRef.current,
        getGameplayHooks: () => gameplayHooksRef.current,
      }

      return () => {
        unbindTypingGuard()
        window.clearInterval(fpsTimer)
        document.removeEventListener("visibilitychange", onVisibility)
        ro.disconnect()
        holdWorld2dSceneCover()
        markTravelPhase("scene-teardown")
        phaserGame?.destroy(true)
        phaserGame = null
        gameRef.current = null
      }
    }

    let cleanup: (() => void) | undefined
    void boot().then((fn) => {
      if (destroyed || !bootGuard.isCurrent(bootId)) {
        fn?.()
        return
      }
      cleanup = fn
    })

    return () => {
      destroyed = true
      holdWorld2dSceneCover()
      bootGuard.invalidate()
      cleanup?.()
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
    // Boot once per region. Live callbacks and spawn data are read from refs so
    // hotspot state updates cannot remount Phaser and reset the player.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, mapBootKey])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shouldIgnoreWorld2dHotkeys(e.target) || shouldIgnoreWorld2dHotkeys(document.activeElement)) {
        return
      }
      if (e.key === "e" || e.key === "E") inputRef.current.pressInteract()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    interactGateRef.current.setTurnPending(disabled)
  }, [disabled])

  useEffect(() => {
    const onHotspot = (event: Event) => {
      const id = (event as CustomEvent<string | null>).detail ?? null
      setNearHotspot(id)
    }
    window.addEventListener(WORLD2D_NEAR_HOTSPOT_EVENT, onHotspot)
    return () => window.removeEventListener(WORLD2D_NEAR_HOTSPOT_EVENT, onHotspot)
  }, [])

  useEffect(() => {
    window.dispatchEvent(new Event(WORLD2D_ACTORS_CHANGED_EVENT))
  }, [actorMarkerKey])

  if (loadFailed) {
    logger.warn("world2d_fallback_explore", { regionId })
    return <>{fallback ?? null}</>
  }

  return (
    <div className={cn("relative h-full min-h-[38dvh] w-full overflow-hidden", className)}>
      <div ref={containerRef} className="h-full w-full touch-none" aria-label="World map" />
      <canvas
        ref={coverRef}
        hidden
        data-testid="world2d-scene-cover"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />
      {loadProgress < 1 && (
        <div
          data-testid="world2d-loading-bar"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1.5 bg-black/40"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(loadProgress * 100)}
        >
          <div className="h-full bg-amber-300" style={{ width: `${Math.round(loadProgress * 100)}%` }} />
        </div>
      )}
      <VirtualJoystick
        disabled={disabled}
        onChange={(vector) => {
          joystickVec.current = vector
        }}
      />
      {showFps && (
        <div
          data-testid="world2d-fps-overlay"
          className="pointer-events-none absolute left-2 top-2 z-40 rounded bg-black/70 px-2 py-1 font-mono text-xs text-lime-300"
        >
          {fps.toFixed(1)} fps
        </div>
      )}
      <InteractPrompt
        visible={Boolean(nearHotspot || interactPrompt)}
        verb={promptVerb}
        mobile={promptMobile}
        disabled={disabled}
        overlayBottomPx={promptMobile ? chromeInsetPx : undefined}
        onTrigger={() => {
          const scene = gameRef.current?.scene.getScene("WorldScene") as
            | { interactHandle?: { trigger: () => void; nearest?: () => unknown } }
            | undefined
          if (scene?.interactHandle?.nearest?.()) scene.interactHandle.trigger()
          else void runInteract()
        }}
      />
      {signText ? (
        <section
          data-testid="world2d-sign-text"
          className={`${promptMobile ? "fixed" : "absolute bottom-3 md:right-[28rem]"} inset-x-3 z-40 rounded-lg border-2 border-[#2a1b33] bg-[#161e2c]/95 p-3 text-[#f6ecdc] shadow-xl`}
          style={promptMobile ? { bottom: chromeInsetPx } : undefined}
        >
          <p className="text-[15px] leading-snug">{signText}</p>
          <button
            type="button"
            className="mt-2 rounded px-2 text-sm text-[#f2be72]"
            style={{ minHeight: 44, minWidth: 44 }}
            onClick={() => setSignText(null)}
          >
            Close
          </button>
        </section>
      ) : null}
      <DialoguePanel
        open={Boolean(dialogue)}
        context={dialogue}
        onClose={() => setDialogue(null)}
        overlayBottomPx={promptMobile ? chromeInsetPx : undefined}
      />
    </div>
  )
}
