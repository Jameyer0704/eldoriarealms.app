"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { patchExploreState } from "@/app/actions/explore-state-actions"
import { conditionsForLocation, filterHotspotsForView } from "@/lib/game/explore/conditions"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { logger } from "@/lib/logger"
import { cn } from "@/lib/utils"
import {
  cameraZoomForViewport,
  cameraZoomWithUserMultiplier,
  clampCameraUserZoomMultiplier,
} from "@/lib/world2d/camera"
import { ART_SPRITE_SCALE, LOGICAL_TILE_PX, MIN_UI_TAP_TARGET_CSS_PX, PHONE_REFERENCE_CSS_WIDTH } from "@/lib/world2d/constants"
import { shortenExitLabel } from "@/lib/world2d/exit-arrow"
import {
  doorIconFrame,
  doorThresholdFrame,
  hotspotMarkerKind,
  inspectMarkerFrame,
  interactSparkleAnim,
  SLICE_MARKER_HIT_ART_PX,
  SLICE_MARKERS_ATLAS_KEY,
  sliceMarkerVariant,
} from "@/lib/world2d/slice-markers"
import { createSpritesV1Animations, queueWorld2dSpriteLoads } from "@/lib/world2d/phaser-assets"
import { questMarkerFrame, questMarkerKindForNpc } from "@/lib/world2d/quest-markers"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { spawnFromSceneNorm } from "@/lib/world2d/map-builder"
import {
  applyCharacterSpriteBody,
  depthFromFeetY,
  NPC_MARKER_TEXTURE,
  spritesV1CharacterForNpc,
  spritesV1IdleAnimKey,
  spritesV1WalkAnimKey,
  npcFacingToWalkDirection,
  WORLD_UI_ATLAS_KEY,
  worldUiHitAreaLogicalPx,
} from "@/lib/world2d/sprites-v1"
import { manifestTilesetEntries, regionMapUrl, WORLD2D_OVERLAY_LAYERS } from "@/lib/world2d/tile-manifest"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import {
  buildWorld2dHotspotRequest,
  buildWorld2dWarpRequest,
  hintForHotspotAction,
  isWorld2dDmVerb,
} from "@/lib/world2d/dm-handoff"
import { findPath } from "@/lib/world2d/pathfind"
import { parseWorld2dPosition, resolveSpawnPosition, world2dPatch } from "@/lib/world2d/position"
import { buildSceneMapFromPack, loadSliceRegion } from "@/lib/world2d/region-loader"
import type { LoadedWorldRegion, World2dPersistedPosition, WorldRegionWarp } from "@/lib/world2d/types"
import type { WorldView2DProps } from "@/components/world2d/world-view-2d"
import type { ExploreScene } from "@/lib/game/explore/schema"

type HubNpcSpawn = ExploreScene["npcSpawns"][number]

type SceneDeps = {
  region: LoadedWorldRegion
  hubScene: ExploreScene
  hubChunk: { chunkX: number; chunkY: number }
  spawn: World2dPersistedPosition
  sceneMap: Map<string, ExploreScene>
  dmCtx: Parameters<typeof buildWorld2dHotspotRequest>[0]
  storyMemory: WorldView2DProps["storyMemory"]
  visibleNpcSpawns: HubNpcSpawn[]
  visibleHotspotIds: Set<string>
  markerTime: string
  onSubmitExploreTurn: WorldView2DProps["onSubmitExploreTurn"]
  persistPos: (pos: World2dPersistedPosition) => void
  setNearHotspot: (id: string | null) => void
  requestInteract: () => void
  onWarp: (warp: WorldRegionWarp) => void
  getBaseZoom: () => number
  setBaseZoom: (z: number) => void
  onSceneCreateFailed: () => void
}

const TAP_MOVE_CANCEL_PX = 14
const WHEEL_ZOOM_STEP = 0.07
function measureParentSize(el: HTMLElement): { width: number; height: number } {
  const width = el.clientWidth || PHONE_REFERENCE_CSS_WIDTH
  const height = el.clientHeight || Math.max(320, Math.floor(width * 0.72))
  return { width, height }
}

function activePointerCount(input: Phaser.Input.InputPlugin): number {
  let count = 0
  if (input.pointer1.isDown) count++
  if (input.pointer2.isDown) count++
  return count
}

function pointerById(input: Phaser.Input.InputPlugin, id: number): Phaser.Input.Pointer | undefined {
  if (input.pointer1.id === id) return input.pointer1
  if (input.pointer2.id === id) return input.pointer2
  return undefined
}

function pinchSpan(input: Phaser.Input.InputPlugin): number | null {
  const p1 = input.pointer1
  const p2 = input.pointer2
  if (!p1.isDown || !p2.isDown) return null
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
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
    className,
    onSubmitExploreTurn,
    fallback,
  } = props

  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<import("phaser").Game | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [regionId, setRegionId] = useState(initialRegionId)
  const [nearHotspot, setNearHotspot] = useState<string | null>(null)
  const [clientTurn, setClientTurn] = useState(0)

  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const conditionContext = useMemo(
    () => conditionsForLocation(scene, storyMemory, allowMature),
    [allowMature, scene, storyMemory],
  )

  const sceneMap = useMemo(() => buildSceneMapFromPack(exploreScenesByLocationId), [exploreScenesByLocationId])
  const region = useMemo(() => loadSliceRegion(regionId, sceneMap), [regionId, sceneMap])
  const hubScene = useMemo(
    () => exploreScenesByLocationId[region.hubLocationId] ?? scene,
    [exploreScenesByLocationId, region.hubLocationId, scene],
  )

  const spawn = useMemo(
    () => resolveSpawnPosition(region, parseWorld2dPosition(exploreState), "default"),
    [exploreState, region],
  )

  const persistPos = useCallback(
    (pos: World2dPersistedPosition) => {
      if (!persistProgress) return
      void patchExploreState(sessionId, world2dPatch(pos)).catch(() => undefined)
    },
    [persistProgress, sessionId],
  )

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

  const visibleHotspotIds = useMemo(
    () =>
      new Set(filterHotspotsForView(hubScene, conditionContext).map((h) => canonicalHotspotId(h.id))),
    [conditionContext, hubScene],
  )

  const visibleNpcSpawns = useMemo(() => {
    return hubScene.npcSpawns.filter(
      (s) =>
        visibleHotspotIds.has(canonicalHotspotId(s.hotspotId)) || visibleHotspotIds.has(s.hotspotId),
    )
  }, [hubScene, visibleHotspotIds])

  const onWarp = useCallback(
    async (warp: WorldRegionWarp) => {
      const nextRegion = warp.toRegionId
      const nextLoaded = loadSliceRegion(nextRegion, sceneMap)
      const nextSpawn = resolveSpawnPosition(nextLoaded, null, warp.toSpawnKey)
      persistPos({ ...nextSpawn, regionId: nextRegion })
      const nextHub = exploreScenesByLocationId[nextLoaded.hubLocationId] ?? hubScene
      const { request, hint } = buildWorld2dWarpRequest(
        { ...dmCtx, scene: nextHub },
        warp,
        region,
      )
      await onSubmitExploreTurn(request, hint)
      setClientTurn((t) => t + 1)
      setRegionId(nextRegion)
    },
    [dmCtx, exploreScenesByLocationId, hubScene, onSubmitExploreTurn, persistPos, region, sceneMap],
  )

  const runInteract = useCallback(async () => {
    if (disabled || !nearHotspot) return
    const hs = hubScene.hotspots.find((h) => h.id === nearHotspot)
    const verb = hs?.defaultAction ?? "inspect"
    const useVerb = isWorld2dDmVerb(verb as never) ? verb : "inspect"
    const req = buildWorld2dHotspotRequest(dmCtx, useVerb as never, nearHotspot)
    await onSubmitExploreTurn(req, hintForHotspotAction(hubScene, req, nearHotspot))
    setClientTurn((t) => t + 1)
  }, [disabled, dmCtx, hubScene, nearHotspot, onSubmitExploreTurn])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let destroyed = false

    const boot = async () => {
      let Phaser: typeof import("phaser")
      try {
        Phaser = await import("phaser")
      } catch (err) {
        logger.warn("world2d_phaser_unavailable", { reason: String(err) })
        setLoadFailed(true)
        return
      }
      if (destroyed) return

      const initialSize = measureParentSize(el)
      const zoomState = { base: cameraZoomForViewport(initialSize.width) }
      let phaserGame: import("phaser").Game | null = null
      const failSceneCreate = () => {
        if (destroyed) return
        phaserGame?.destroy(true)
        phaserGame = null
        gameRef.current = null
        setLoadFailed(true)
      }
      const deps: SceneDeps = {
        region,
        hubScene,
        hubChunk,
        spawn,
        sceneMap,
        dmCtx,
        storyMemory,
        visibleNpcSpawns,
        visibleHotspotIds,
        markerTime: conditionContext.time,
        onSubmitExploreTurn,
        persistPos,
        setNearHotspot,
        requestInteract: () => runInteract(),
        onWarp: (w) => void onWarp(w),
        getBaseZoom: () => zoomState.base,
        setBaseZoom: (z) => {
          zoomState.base = z
        },
        onSceneCreateFailed: failSceneCreate,
      }

      class WorldScene extends Phaser.Scene {
        player!: Phaser.Physics.Arcade.Sprite
        cursors!: Phaser.Types.Input.Keyboard.CursorKeys
        wasd!: Record<string, Phaser.Input.Keyboard.Key>
        npcFeet: Array<{ sprite: Phaser.GameObjects.Sprite; npcId: string; hotspotId: string }> = []
        selectionRing!: Phaser.GameObjects.Image
        talkBubble!: Phaser.GameObjects.Image
        questPins = new Map<string, Phaser.GameObjects.Image>()
        bobPhase = 0
        path: Array<{ col: number; row: number }> = []
        facing = deps.spawn.facing ?? "down"
        moving = false
        warpCooldown = 0
        joyVec = { x: 0, y: 0 }
        userZoomMult = 1
        pinchSpan0 = 0
        pinchMult0 = 1
        pinchActive = false
        tapPointerId: number | null = null
        tapStartX = 0
        tapStartY = 0
        tapCancelled = false
        markerClicked = false

        constructor() {
          super("WorldScene")
        }

        applyCameraZoom() {
          const cam = this.cameras.main
          cam.setZoom(cameraZoomWithUserMultiplier(deps.getBaseZoom(), this.userZoomMult))
        }

        setUserZoomMult(next: number) {
          this.userZoomMult = clampCameraUserZoomMultiplier(next)
          this.applyCameraZoom()
        }

        tryStartPinch() {
          const span = pinchSpan(this.input)
          if (span === null || span < 8) return false
          this.pinchActive = true
          this.pinchSpan0 = span
          this.pinchMult0 = this.userZoomMult
          this.tapCancelled = true
          this.tapPointerId = null
          return true
        }

        updatePinch() {
          const span = pinchSpan(this.input)
          if (span === null) {
            this.pinchActive = false
            return
          }
          if (!this.pinchActive) this.tryStartPinch()
          if (!this.pinchActive || this.pinchSpan0 <= 0) return
          this.setUserZoomMult(this.pinchMult0 * (span / this.pinchSpan0))
        }

        queueTapMove(pointer: Phaser.Input.Pointer) {
          if (pointer.y > this.scale.height * 0.72) return
          const col = Math.floor(pointer.worldX / LOGICAL_TILE_PX)
          const row = Math.floor(pointer.worldY / LOGICAL_TILE_PX)
          const startCol = Math.floor(this.player.x / LOGICAL_TILE_PX)
          const startRow = Math.floor(this.player.y / LOGICAL_TILE_PX)
          this.path = findPath(deps.region.collision, { col: startCol, row: startRow }, { col, row })
        }

        preload() {
          const mapPath = regionMapUrl(deps.region.regionId)
          if (mapPath) {
            this.load.tilemapTiledJSON("region-map", mapPath)
          }
          for (const { name, image } of manifestTilesetEntries()) {
            if (!this.textures.exists(name)) this.load.image(name, image)
          }
          queueWorld2dSpriteLoads(this.load)
        }

        create() {
          try {
            this.runWorldCreate()
          } catch (err) {
            logger.warn("world2d_scene_create_failed", { reason: String(err) })
            deps.onSceneCreateFailed()
          }
        }

        bindMarkerHit(
          target: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite,
          hotspotId: string | undefined,
        ) {
          const hit = SLICE_MARKER_HIT_ART_PX
          target.setInteractive(
            new Phaser.Geom.Rectangle(-hit / 2, -hit, hit, hit),
            Phaser.Geom.Rectangle.Contains,
          )
          if (target.input) target.input.cursor = "pointer"
          target.on("pointerup", () => {
            this.markerClicked = true
            if (!hotspotId) return
            deps.setNearHotspot(canonicalHotspotId(hotspotId))
            deps.requestInteract()
          })
        }

        placeDoorMarker(
          c: { x: number; y: number },
          label: string,
          locked: boolean,
          hotspotId?: string,
        ) {
          const variant = sliceMarkerVariant(deps.markerTime)
          if (!locked) {
            this.add
              .image(c.x, c.y, SLICE_MARKERS_ATLAS_KEY, doorThresholdFrame(variant))
              .setScale(ART_SPRITE_SCALE)
              .setOrigin(0.5, 0.5)
              .setDepth(3)
          }
          const icon = this.add
            .image(c.x, c.y, SLICE_MARKERS_ATLAS_KEY, doorIconFrame(variant, locked))
            .setScale(ART_SPRITE_SCALE)
            .setOrigin(0.5, 1)
            .setDepth(depthFromFeetY(c.y) + 2)
          this.bindMarkerHit(icon, locked ? undefined : hotspotId)
          const short = shortenExitLabel(label)
          const text = this.add
            .text(c.x, c.y + 14, short, {
              fontFamily: "Plus Jakarta Sans, system-ui, sans-serif",
              fontSize: `${Math.round(11 * ART_SPRITE_SCALE)}px`,
              color: "#ffe7b8",
              stroke: "#1a1410",
              strokeThickness: 3,
              align: "center",
            })
            .setOrigin(0.5, 0)
            .setDepth(depthFromFeetY(c.y) + 3)
          text.setShadow(0, 1, "#000000", 4, true, true)
        }

        placeHotspotMarker(
          c: { x: number; y: number },
          kind: "inspect" | "interact",
          hotspotId: string,
        ) {
          const variant = sliceMarkerVariant(deps.markerTime)
          if (kind === "inspect") {
            const icon = this.add
              .image(c.x, c.y - 10, SLICE_MARKERS_ATLAS_KEY, inspectMarkerFrame(variant))
              .setScale(ART_SPRITE_SCALE)
              .setOrigin(0.5, 1)
              .setDepth(depthFromFeetY(c.y) + 2)
            this.bindMarkerHit(icon, hotspotId)
            return
          }
          const sparkle = this.add
            .sprite(c.x, c.y - 10, SLICE_MARKERS_ATLAS_KEY, `interact-sparkle-${variant}-0`)
            .setScale(ART_SPRITE_SCALE)
            .setOrigin(0.5, 1)
            .setDepth(depthFromFeetY(c.y) + 2)
          const anim = interactSparkleAnim(variant)
          if (this.anims.exists(anim)) sparkle.play(anim)
          this.bindMarkerHit(sparkle, hotspotId)
        }

        runWorldCreate() {
          const { collision } = deps.region
          const worldW = collision.cols * LOGICAL_TILE_PX
          const worldH = collision.rows * LOGICAL_TILE_PX

          let paintedTiles = false
          if (this.cache.tilemap.exists("region-map")) {
            try {
              const map = this.make.tilemap({ key: "region-map" })
              const tilesets = map.tilesets
                .map((ts) => map.addTilesetImage(ts.name, ts.name))
                .filter((t): t is Phaser.Tilemaps.Tileset => t !== null)
              if (tilesets.length) {
                const baseLayers = ["ground", "water_and_edges", "buildings"] as const
                const overlaySet = new Set<string>(WORLD2D_OVERLAY_LAYERS)
                for (const layerName of [...baseLayers, ...WORLD2D_OVERLAY_LAYERS]) {
                  if (map.getLayerIndex(layerName) === null) continue
                  const layer = map.createLayer(layerName, tilesets, 0, 0)
                  const depth = overlaySet.has(layerName) ? 4 : layerName === "ground" ? 0 : layerName === "water_and_edges" ? 1 : 2
                  layer?.setScale(ART_SPRITE_SCALE).setDepth(depth)
                  paintedTiles = Boolean(layer) || paintedTiles
                }
              }
            } catch (err) {
              logger.warn("world2d_tilemap_layer_failed", { reason: String(err) })
            }
          }

          if (!paintedTiles) {
            for (let row = 0; row < collision.rows; row++) {
              for (let col = 0; col < collision.cols; col++) {
                const walk = collision.walkable[row]?.[col]
                this.add
                  .rectangle(
                    col * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
                    row * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
                    LOGICAL_TILE_PX,
                    LOGICAL_TILE_PX,
                    walk ? 0x4a7a52 : 0x2a2e36,
                  )
                  .setDepth(0)
              }
            }
          }

          createSpritesV1Animations(this.anims)

          const markedDoors = new Set<string>()
          for (const warp of deps.region.warps) {
            const c = tileCenterPx(warp.tileX, warp.tileY)
            const hotspotId = warp.exitHotspotId
            const locked = hotspotId
              ? !deps.visibleHotspotIds.has(canonicalHotspotId(hotspotId))
              : false
            this.placeDoorMarker(c, warp.label ?? warp.toRegionId, locked, hotspotId)
            if (hotspotId) markedDoors.add(canonicalHotspotId(hotspotId))
          }

          for (const exit of deps.hubScene.exits) {
            const hs = deps.hubScene.hotspots.find((h) => h.id === exit.hotspotId)
            if (!hs) continue
            const id = canonicalHotspotId(hs.id)
            if (markedDoors.has(id)) continue
            const tile = spawnFromSceneNorm(hs.standAt.x, hs.standAt.y, deps.hubChunk.chunkX, deps.hubChunk.chunkY)
            const c = tileCenterPx(tile.tileX, tile.tileY)
            const locked = !deps.visibleHotspotIds.has(id)
            this.placeDoorMarker(c, exit.label ?? hs.label ?? exit.to, locked, hs.id)
            markedDoors.add(id)
          }

          for (const hs of deps.hubScene.hotspots) {
            const kind = hotspotMarkerKind(hs)
            if (!kind || kind === "door") continue
            const id = canonicalHotspotId(hs.id)
            if (!deps.visibleHotspotIds.has(id)) continue
            const tile = spawnFromSceneNorm(hs.standAt.x, hs.standAt.y, deps.hubChunk.chunkX, deps.hubChunk.chunkY)
            const c = tileCenterPx(tile.tileX, tile.tileY)
            this.placeHotspotMarker(c, kind, hs.id)
          }

          for (const spawnRow of deps.visibleNpcSpawns) {
            const character = spritesV1CharacterForNpc(spawnRow.npcId)
            const facing = npcFacingToWalkDirection(spawnRow.facing)
            const tile = spawnFromSceneNorm(spawnRow.at.x, spawnRow.at.y, deps.hubChunk.chunkX, deps.hubChunk.chunkY)
            const pos = tileCenterPx(tile.tileX, tile.tileY)
            const texture = character ? `${character}-walk` : NPC_MARKER_TEXTURE
            const sprite = this.add.sprite(pos.x, pos.y, texture, 0)
            sprite.setScale(ART_SPRITE_SCALE)
            sprite.setOrigin(0.5, 1)
            const idleKey = character ? spritesV1IdleAnimKey(character, facing) : null
            if (idleKey && this.anims.exists(idleKey)) sprite.anims.play(idleKey)

            const pinKind = questMarkerKindForNpc(deps.storyMemory?.explore, spawnRow.npcId)
            if (pinKind) {
              const pin = this.add
                .image(pos.x, pos.y - 56 * ART_SPRITE_SCALE, WORLD_UI_ATLAS_KEY, questMarkerFrame(pinKind))
                .setScale(ART_SPRITE_SCALE)
                .setOrigin(0.5, 1)
              this.questPins.set(spawnRow.hotspotId, pin)
            }

            const hit = worldUiHitAreaLogicalPx("talk-bubble")
            const zone = this.add.zone(pos.x, pos.y - 24 * ART_SPRITE_SCALE, hit.width, hit.height)
            zone.setInteractive({ useHandCursor: true })
            zone.on("pointerup", () => {
              deps.setNearHotspot(canonicalHotspotId(spawnRow.hotspotId))
              deps.requestInteract()
            })

            this.npcFeet.push({
              sprite,
              npcId: spawnRow.npcId,
              hotspotId: canonicalHotspotId(spawnRow.hotspotId),
            })
          }

          this.selectionRing = this.add
            .image(0, 0, WORLD_UI_ATLAS_KEY, "selection-ring")
            .setScale(ART_SPRITE_SCALE)
            .setOrigin(0.5, 0.5)
            .setVisible(false)
            .setDepth(5)

          this.talkBubble = this.add
            .image(0, 0, WORLD_UI_ATLAS_KEY, "talk-bubble")
            .setScale(ART_SPRITE_SCALE)
            .setOrigin(0.5, 1)
            .setVisible(false)
            .setDepth(20)

          const startPos = tileCenterPx(deps.spawn.tileX, deps.spawn.tileY)
          this.player = this.physics.add.sprite(startPos.x, startPos.y, "player-walk", 0)
          applyCharacterSpriteBody(this.player)
          this.player.setDepth(depthFromFeetY(this.player.y))
          const spawnFacing = deps.spawn.facing ?? "down"
          this.facing = spawnFacing
          this.player.anims.play(spritesV1IdleAnimKey("player", spawnFacing))

          this.cursors = this.input.keyboard!.createCursorKeys()
          this.wasd = this.input.keyboard!.addKeys("W,S,A,D") as Record<string, Phaser.Input.Keyboard.Key>

          const cam = this.cameras.main
          cam.setBounds(0, 0, worldW, worldH)
          cam.startFollow(this.player, true, 0.12, 0.12)
          cam.setRoundPixels(true)
          this.applyCameraZoom()

          this.scale.on(Phaser.Scale.Events.RESIZE, (size: Phaser.Structs.Size) => {
            deps.setBaseZoom(cameraZoomForViewport(size.width))
            this.applyCameraZoom()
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
              this.setUserZoomMult(this.userZoomMult + dir * WHEEL_ZOOM_STEP)
            },
          )

          this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
            if (activePointerCount(this.input) >= 2) {
              this.tryStartPinch()
              return
            }
            this.tapPointerId = pointer.id
            this.tapStartX = pointer.x
            this.tapStartY = pointer.y
            this.tapCancelled = false
          })

          this.input.on("pointermove", () => {
            if (activePointerCount(this.input) >= 2) {
              this.updatePinch()
              return
            }
            if (this.tapPointerId === null || this.tapCancelled) return
            const p =
              this.tapPointerId === null ? undefined : pointerById(this.input, this.tapPointerId)
            if (!p?.isDown) return
            if (Math.hypot(p.x - this.tapStartX, p.y - this.tapStartY) > TAP_MOVE_CANCEL_PX) {
              this.tapCancelled = true
            }
          })

          this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
            if (activePointerCount(this.input) >= 1) {
              this.updatePinch()
              return
            }
            this.pinchActive = false
            if (
              this.tapPointerId === pointer.id &&
              !this.tapCancelled &&
              !this.pinchActive &&
              !this.markerClicked
            ) {
              this.queueTapMove(pointer)
            }
            this.markerClicked = false
            this.tapPointerId = null
          })
        }

        update(_time: number, delta: number) {
          const speed = 110
          let vx = 0
          let vy = 0
          if (this.cursors.left?.isDown || this.wasd.A?.isDown) vx = -1
          else if (this.cursors.right?.isDown || this.wasd.D?.isDown) vx = 1
          if (this.cursors.up?.isDown || this.wasd.W?.isDown) vy = -1
          else if (this.cursors.down?.isDown || this.wasd.S?.isDown) vy = 1

          if (vx !== 0 || vy !== 0) {
            this.path = []
            const len = Math.hypot(vx, vy) || 1
            this.player.setVelocity((vx / len) * speed, (vy / len) * speed)
            this.facing =
              vy > 0 ? "down" : vy < 0 ? "up" : vx < 0 ? "left" : "right"
            this.moving = true
            this.player.anims.play(spritesV1WalkAnimKey("player", this.facing), true)
          } else if (this.path.length > 1) {
            const next = this.path[1]!
            const target = tileCenterPx(next.col, next.row)
            const dx = target.x - this.player.x
            const dy = target.y - this.player.y
            const dist = Math.hypot(dx, dy)
            if (dist < 4) this.path.shift()
            else {
              this.player.setVelocity((dx / dist) * speed, (dy / dist) * speed)
              this.facing =
                Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy > 0 ? "down" : "up"
              this.moving = true
              this.player.anims.play(spritesV1WalkAnimKey("player", this.facing), true)
            }
          } else {
            this.player.setVelocity(0, 0)
            this.moving = false
            this.player.anims.play(spritesV1IdleAnimKey("player", this.facing))
          }

          this.player.setDepth(depthFromFeetY(this.player.y))
          for (const { sprite } of this.npcFeet) {
            sprite.setDepth(depthFromFeetY(sprite.y))
          }

          const col = Math.floor(this.player.x / LOGICAL_TILE_PX)
          const row = Math.floor(this.player.y / LOGICAL_TILE_PX)
          deps.persistPos({ regionId: deps.region.regionId, tileX: col, tileY: row, facing: this.facing })

          let closest: string | null = null
          let closestD = 999
          let closestX = 0
          let closestY = 0
          for (const hs of deps.region.hotspots) {
            if (hs.locationId !== deps.hubScene.locationId) continue
            const d = Math.abs(hs.standTileX - col) + Math.abs(hs.standTileY - row)
            if (d <= 1.5 && d < closestD) {
              closestD = d
              closest = hs.hotspotId
              const c = tileCenterPx(hs.standTileX, hs.standTileY)
              closestX = c.x
              closestY = c.y
            }
          }
          deps.setNearHotspot(closest)

          this.bobPhase += delta * 0.005
          const bob = Math.sin(this.bobPhase) * 3 * ART_SPRITE_SCALE
          for (const [hotspotId, pin] of this.questPins) {
            const actor = this.npcFeet.find((n) => n.hotspotId === canonicalHotspotId(hotspotId))
            if (!actor) continue
            pin.setPosition(actor.sprite.x, actor.sprite.y - 56 * ART_SPRITE_SCALE + bob)
            pin.setDepth(depthFromFeetY(actor.sprite.y) + 1)
          }

          if (closest) {
            this.selectionRing.setVisible(true)
            this.selectionRing.setPosition(closestX, closestY + 4 * ART_SPRITE_SCALE)
            this.selectionRing.setDepth(depthFromFeetY(closestY) - 1)
            this.talkBubble.setVisible(true)
            this.talkBubble.setPosition(closestX, closestY - 40 * ART_SPRITE_SCALE + bob)
            this.talkBubble.setDepth(depthFromFeetY(closestY) + 2)
          } else {
            this.selectionRing.setVisible(false)
            this.talkBubble.setVisible(false)
          }

          if (this.warpCooldown <= 0) {
            for (const warp of deps.region.warps) {
              if (warp.tileX === col && warp.tileY === row) {
                deps.onWarp(warp)
                this.warpCooldown = 2000
                break
              }
            }
          } else {
            this.warpCooldown -= delta
          }
        }
      }

      phaserGame = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: el,
        backgroundColor: "#1a1f28",
        scale: {
          mode: Phaser.Scale.RESIZE,
          width: initialSize.width,
          height: initialSize.height,
          autoRound: true,
        },
        physics: {
          default: "arcade",
          arcade: { gravity: { x: 0, y: 0 } },
        },
        render: { pixelArt: true, roundPixels: true, antialias: false },
        fps: { target: 60 },
        scene: WorldScene,
      })

      gameRef.current = phaserGame

      const ro = new ResizeObserver(() => {
        const next = measureParentSize(el)
        phaserGame?.scale.resize(next.width, next.height)
        zoomState.base = cameraZoomForViewport(next.width)
        const scene = phaserGame?.scene.getScene("WorldScene") as { applyCameraZoom?: () => void } | null
        scene?.applyCameraZoom?.()
      })
      ro.observe(el)

      return () => {
        ro.disconnect()
        phaserGame?.destroy(true)
        phaserGame = null
        gameRef.current = null
      }
    }

    let cleanup: (() => void) | undefined
    void boot().then((fn) => {
      cleanup = fn
    })

    return () => {
      destroyed = true
      cleanup?.()
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [
    dmCtx,
    exploreScenesByLocationId,
    hubChunk,
    hubScene,
    onSubmitExploreTurn,
    onWarp,
    persistPos,
    region,
    runInteract,
    spawn,
    storyMemory,
    visibleNpcSpawns,
    visibleHotspotIds,
    conditionContext.time,
  ])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "e" || e.key === "E") void runInteract()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [runInteract])

  if (loadFailed) {
    logger.warn("world2d_fallback_explore", { regionId })
    return <>{fallback ?? null}</>
  }

  return (
    <div className={cn("relative h-full min-h-[38dvh] w-full overflow-hidden", className)}>
      <div ref={containerRef} className="h-full w-full touch-none" aria-label="World map" />
      {nearHotspot && (
        <button
          type="button"
          className="absolute bottom-4 right-4 z-20 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg"
          style={{ minHeight: MIN_UI_TAP_TARGET_CSS_PX, minWidth: MIN_UI_TAP_TARGET_CSS_PX }}
          disabled={disabled}
          onClick={() => void runInteract()}
        >
          Interact (E)
        </button>
      )}
    </div>
  )
}