// Shared contract for the Eldoria 3D world (Three.js + React Three Fiber).
// Owned by Leo. Workstreams may ADD optional fields; do not rename or remove.
export type Vec3 = [number, number, number]

export type TimeOfDay = "dawn" | "day" | "dusk" | "night"
export type Weather = "clear" | "fog" | "rain" | "storm"

export type AnimState =
  | "idle" | "walk" | "run" | "talk" | "interact"
  | "attack" | "cast" | "block" | "hit" | "death" | "victory"

export type ActorKind = "player" | "npc" | "enemy"

export interface ActorSpec {
  id: string                // authored NPC id / enemy id / "player"
  kind: ActorKind
  modelId: string           // key in lib/world3d/actors/registry.ts
  displayName: string
  position: Vec3
  facing?: number           // radians, Y axis
  anim?: AnimState
  tint?: Record<string, string> // material slot -> hex (outfits, hair)
  scale?: number
}

export type HotspotKind = "npc" | "item" | "examine" | "door"

export interface Hotspot {
  id: string
  kind: HotspotKind
  refId: string             // authored npc/item/examine id the turn pipeline understands
  label: string
  position: Vec3
  radius: number
}

export interface Exit {
  id: string
  toLocationId: string      // authored location id (content JSON)
  label: string
  position: Vec3
  radius: number
}

export interface PropPlacement {
  modelId: string           // key in lib/world3d/levels/props-registry.ts
  position: Vec3
  rotationY?: number
  scale?: number
}

export interface LevelDef {
  locationId: string        // authored location id, e.g. "loc-harbor-docks"
  name: string
  ground: { modelId?: string; size: [number, number]; material?: string }
  props: PropPlacement[]
  spawn: Vec3
  exits: Exit[]
  hotspots: Hotspot[]
  ambient: { defaultTime: TimeOfDay; defaultWeather: Weather; palette?: string }
  bounds: { min: Vec3; max: Vec3 }
}

export type InteractTarget =
  | { type: "hotspot"; hotspot: Hotspot }
  | { type: "actor"; actor: ActorSpec }
  | { type: "exit"; exit: Exit }

export interface WorldCanvasProps {
  level: LevelDef
  actors: ActorSpec[]
  timeOfDay: TimeOfDay
  weather: Weather
  quality?: "low" | "medium" | "high" | "auto"
  combat?: unknown          // CombatSceneState from lib/world3d/combat3d (WS-E4)
  onInteract?: (target: InteractTarget) => void   // player arrived at target
  onExit?: (exit: Exit) => void
  onReady?: () => void
  className?: string
}
