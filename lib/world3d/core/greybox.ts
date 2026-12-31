import type { LevelDef, PropPlacement, Vec3 } from "@/lib/world3d/types"

/** Placeholder model ids the E1 greybox understands. E3 replaces these with real props. */
export const GREYBOX = {
  crate: "greybox-crate",
  barrel: "greybox-barrel",
  lantern: "greybox-lantern",
  bollard: "greybox-bollard",
  rope: "greybox-rope",
  warehouse: "greybox-warehouse",
  stall: "greybox-stall",
  pier: "greybox-pier",
  ferry: "greybox-ferry",
  register: "greybox-register",
  bead: "greybox-bead",
  door: "greybox-door",
  wall: "greybox-wall",
  piling: "greybox-piling",
} as const

export type GreyboxId = (typeof GREYBOX)[keyof typeof GREYBOX]

export interface CollisionBox {
  position: Vec3
  size: Vec3
  walkable: boolean
}

const OBSTACLE_SIZE: Record<string, Vec3> = {
  [GREYBOX.crate]: [0.95, 1.4, 0.95],
  [GREYBOX.barrel]: [0.7, 1.3, 0.7],
  [GREYBOX.warehouse]: [9.2, 5.2, 6.4],
  [GREYBOX.stall]: [3.2, 2.6, 2.4],
  [GREYBOX.ferry]: [3.4, 2.2, 8.5],
  [GREYBOX.register]: [0.8, 1.4, 0.8],
  [GREYBOX.wall]: [1, 3, 1],
  [GREYBOX.door]: [1.6, 2.8, 0.5],
}

export function isLanternModel(modelId: string): boolean {
  return modelId === GREYBOX.lantern || modelId.includes("lantern")
}

export function collisionForProp(prop: PropPlacement): CollisionBox | null {
  const size = OBSTACLE_SIZE[prop.modelId]
  if (!size) return null
  const scale = prop.scale ?? 1
  return {
    position: prop.position,
    size: [size[0] * scale, size[1] * scale, size[2] * scale],
    walkable: false,
  }
}

export function walkableDeck(level: LevelDef): CollisionBox {
  const [w, d] = level.ground.size
  return {
    position: [0, -0.08, 0],
    size: [w, 0.16, d],
    walkable: true,
  }
}

export function pierDeck(level: LevelDef): CollisionBox | null {
  const pier = level.props.find((p) => p.modelId === GREYBOX.pier)
  if (!pier) return null
  const scale = pier.scale ?? 1
  return {
    position: [pier.position[0], -0.04, pier.position[2]],
    size: [4.2 * scale, 0.18, 9.5 * scale],
    walkable: true,
  }
}

export function lanternPositions(level: LevelDef): Vec3[] {
  return level.props.filter((p) => isLanternModel(p.modelId)).map((p) => [p.position[0], p.position[1] + 2.35, p.position[2]])
}

export function nearestLanterns(positions: Vec3[], origin: Vec3, count: number): Vec3[] {
  return [...positions]
    .sort((a, b) => {
      const da = (a[0] - origin[0]) ** 2 + (a[2] - origin[2]) ** 2
      const db = (b[0] - origin[0]) ** 2 + (b[2] - origin[2]) ** 2
      return da - db
    })
    .slice(0, count)
}
