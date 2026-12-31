/** Props registry for E3 levels. modelId keys match LevelDef placements. */

export type PropKit = "hexagon" | "dungeon" | "furniture" | "restaurant" | "pirate" | "town" | "fx"

export interface PropDef {
  modelId: string
  kit: PropKit
  /** Public URL of the packed GLB. Null for procedural props built in the level builder. */
  url: string | null
  /** Named node inside the packed GLB. */
  node: string
  /** Multiplier that brings the source kit to human / harbor scale. */
  defaultScale: number
  /** Native mesh size in meters before defaultScale: width, height, depth. */
  nativeSize: [number, number, number]
  walkable?: boolean
  obstacle?: boolean
  lantern?: boolean
}

const HEX = "/models/env/kaykit-hexagon.glb"
const DUN = "/models/env/kaykit-dungeon.glb"
const PIR = "/models/env/kenney-pirate.glb"
const TOWN = "/models/env/kenney-town.glb"
const FURN = "/models/props/kaykit-furniture.glb"
const REST = "/models/props/kaykit-restaurant.glb"

const HEX_SCALE = 4.4
const STALL_SCALE = 2.35
const TOWN_SCALE = 2.2

function prop(
  modelId: string,
  kit: PropKit,
  url: string | null,
  nativeSize: [number, number, number],
  defaultScale: number,
  flags: Partial<Pick<PropDef, "walkable" | "obstacle" | "lantern">> = {},
): PropDef {
  return { modelId, kit, url, node: modelId, defaultScale, nativeSize, ...flags }
}

export const PROP_REGISTRY: Record<string, PropDef> = {
  "hex-tavern": prop("hex-tavern", "hexagon", HEX, [1.172, 1.397, 1.332], HEX_SCALE, { obstacle: true }),
  "hex-market": prop("hex-market", "hexagon", HEX, [1.799, 0.982, 1.316], HEX_SCALE, { obstacle: true }),
  "hex-home-a": prop("hex-home-a", "hexagon", HEX, [0.792, 0.93, 0.854], HEX_SCALE, { obstacle: true }),
  "hex-home-b": prop("hex-home-b", "hexagon", HEX, [0.875, 1.28, 1.099], HEX_SCALE, { obstacle: true }),
  "hex-tower-a": prop("hex-tower-a", "hexagon", HEX, [0.993, 2.192, 1.153], HEX_SCALE, { obstacle: true }),
  "hex-tower-b": prop("hex-tower-b", "hexagon", HEX, [1.197, 2.485, 1.383], HEX_SCALE, { obstacle: true }),
  "hex-church": prop("hex-church", "hexagon", HEX, [1.029, 1.645, 1.155], HEX_SCALE, { obstacle: true }),
  "hex-castle": prop("hex-castle", "hexagon", HEX, [1.975, 3.979, 2.256], HEX_SCALE, { obstacle: true }),
  "hex-well": prop("hex-well", "hexagon", HEX, [0.652, 0.826, 0.751], HEX_SCALE, { obstacle: true }),
  "hex-blacksmith": prop("hex-blacksmith", "hexagon", HEX, [1.288, 0.985, 1.245], HEX_SCALE, { obstacle: true }),
  "hex-watermill": prop("hex-watermill", "hexagon", HEX, [1.05, 1.568, 1.236], HEX_SCALE, { obstacle: true }),
  "hex-bridge": prop("hex-bridge", "hexagon", HEX, [1.333, 1.25, 1.924], 3.1, { walkable: true }),
  "hex-wall": prop("hex-wall", "hexagon", HEX, [2.0, 1.1, 0.8], HEX_SCALE, { obstacle: true }),
  "hex-wall-gate": prop("hex-wall-gate", "hexagon", HEX, [2.0, 1.414, 0.896], HEX_SCALE, { obstacle: true }),
  "hex-fence": prop("hex-fence", "hexagon", HEX, [0.1, 0.55, 1.155], HEX_SCALE, { obstacle: true }),
  "hex-tree": prop("hex-tree", "hexagon", HEX, [0.574, 1.196, 0.547], HEX_SCALE, { obstacle: true }),
  "hex-trees": prop("hex-trees", "hexagon", HEX, [1.751, 1.295, 1.814], HEX_SCALE, { obstacle: true }),
  "hex-rock": prop("hex-rock", "hexagon", HEX, [0.298, 0.069, 0.284], HEX_SCALE),
  "hex-crate": prop("hex-crate", "hexagon", HEX, [0.21, 0.21, 0.21], HEX_SCALE, { obstacle: true }),
  "hex-crate-small": prop("hex-crate-small", "hexagon", HEX, [0.14, 0.14, 0.14], HEX_SCALE, { obstacle: true }),
  "hex-crate-open": prop("hex-crate-open", "hexagon", HEX, [0.332, 0.206, 0.2], HEX_SCALE, { obstacle: true }),
  "hex-barrel": prop("hex-barrel", "hexagon", HEX, [0.201, 0.212, 0.201], HEX_SCALE, { obstacle: true }),
  "hex-sack": prop("hex-sack", "hexagon", HEX, [0.107, 0.065, 0.16], HEX_SCALE),
  "hex-tent": prop("hex-tent", "hexagon", HEX, [0.516, 0.516, 0.516], HEX_SCALE, { obstacle: true }),
  "hex-flag": prop("hex-flag", "hexagon", HEX, [0.055, 0.277, 0.264], HEX_SCALE),
  "hex-pallet": prop("hex-pallet", "hexagon", HEX, [0.3, 0.08, 0.3], HEX_SCALE),
  "hex-wheelbarrow": prop("hex-wheelbarrow", "hexagon", HEX, [0.238, 0.188, 0.506], HEX_SCALE, { obstacle: true }),
  "hex-ladder": prop("hex-ladder", "hexagon", HEX, [0.253, 0.77, 0.051], HEX_SCALE),
  "hex-lumber": prop("hex-lumber", "hexagon", HEX, [0.686, 0.21, 0.33], HEX_SCALE, { obstacle: true }),

  "dun-wall": prop("dun-wall", "dungeon", DUN, [4, 4, 1], 1, { obstacle: true }),
  "dun-wall-door": prop("dun-wall-door", "dungeon", DUN, [4, 4, 1], 1, { obstacle: true }),
  "dun-wall-window": prop("dun-wall-window", "dungeon", DUN, [4, 4, 1], 1, { obstacle: true }),
  "dun-wall-corner": prop("dun-wall-corner", "dungeon", DUN, [2.5, 4, 2.5], 1, { obstacle: true }),
  "dun-wall-half": prop("dun-wall-half", "dungeon", DUN, [2, 4, 1], 1, { obstacle: true }),
  "dun-wall-arch": prop("dun-wall-arch", "dungeon", DUN, [4, 4, 1], 1, { obstacle: true }),
  "dun-floor-wood": prop("dun-floor-wood", "dungeon", DUN, [4, 0.15, 4], 1, { walkable: true }),
  "dun-floor-wood-dark": prop("dun-floor-wood-dark", "dungeon", DUN, [4, 0.15, 4], 1, { walkable: true }),
  "dun-floor-tile": prop("dun-floor-tile", "dungeon", DUN, [4, 0.15, 4], 1, { walkable: true }),
  "dun-stairs": prop("dun-stairs", "dungeon", DUN, [3.3, 4.05, 6], 1, { walkable: true }),
  "dun-pillar": prop("dun-pillar", "dungeon", DUN, [1.5, 4, 1.5], 1, { obstacle: true }),
  "dun-banner": prop("dun-banner", "dungeon", DUN, [1.5, 3.196, 0.312], 1),
  "dun-banner-red": prop("dun-banner-red", "dungeon", DUN, [1.5, 3.196, 0.312], 1),
  "dun-crates": prop("dun-crates", "dungeon", DUN, [2.089, 2.142, 2.249], 1, { obstacle: true }),
  "dun-barrel": prop("dun-barrel", "dungeon", DUN, [1.8, 2, 1.8], 0.72, { obstacle: true }),
  "dun-barrel-small": prop("dun-barrel-small", "dungeon", DUN, [1.001, 1.018, 1.001], 1, { obstacle: true }),
  "dun-keg": prop("dun-keg", "dungeon", DUN, [1.8, 2.051, 2], 0.7, { obstacle: true }),
  "dun-table": prop("dun-table", "dungeon", DUN, [2, 1, 2], 1, { obstacle: true }),
  "dun-table-long": prop("dun-table-long", "dungeon", DUN, [2, 1, 4], 1, { obstacle: true }),
  "dun-table-small": prop("dun-table-small", "dungeon", DUN, [1, 1, 1], 1, { obstacle: true }),
  "dun-chair": prop("dun-chair", "dungeon", DUN, [0.75, 1.227, 0.75], 1),
  "dun-stool": prop("dun-stool", "dungeon", DUN, [0.75, 0.5, 0.75], 1),
  "dun-shelf": prop("dun-shelf", "dungeon", DUN, [2, 0.45, 0.5], 1),
  "dun-shelves": prop("dun-shelves", "dungeon", DUN, [2, 1.95, 0.5], 1, { obstacle: true }),
  "dun-chest": prop("dun-chest", "dungeon", DUN, [1.7, 1.3, 1.446], 1, { obstacle: true }),
  "dun-torch": prop("dun-torch", "dungeon", DUN, [0.55, 1.126, 0.55], 1, { lantern: true }),
  "dun-candle": prop("dun-candle", "dungeon", DUN, [0.334, 1.051, 0.329], 1, { lantern: true }),
  "dun-candle-triple": prop("dun-candle-triple", "dungeon", DUN, [0.501, 0.873, 0.39], 1, { lantern: true }),
  "dun-bottle": prop("dun-bottle", "dungeon", DUN, [0.368, 0.886, 0.368], 1),
  "dun-plate": prop("dun-plate", "dungeon", DUN, [0.971, 0.129, 0.971], 1),
  "dun-plate-food": prop("dun-plate-food", "dungeon", DUN, [1.025, 0.788, 0.971], 1),
  "dun-torch-mounted": prop("dun-torch-mounted", "dungeon", DUN, [0.55, 1.062, 0.616], 1, { lantern: true }),
  "dun-barrel-stack": prop("dun-barrel-stack", "dungeon", DUN, [1.85, 1.77, 1.0], 1, { obstacle: true }),
  "dun-shelf-candles": prop("dun-shelf-candles", "dungeon", DUN, [1.0, 0.994, 0.5], 1, { lantern: true }),
  "dun-box": prop("dun-box", "dungeon", DUN, [1.5, 1.5, 1.5], 1, { obstacle: true }),

  "furn-lamp": prop("furn-lamp", "furniture", FURN, [1, 2.52, 1], 1, { lantern: true }),
  "furn-lamp-table": prop("furn-lamp-table", "furniture", FURN, [1, 1.022, 1], 1, { lantern: true }),
  "furn-cabinet": prop("furn-cabinet", "furniture", FURN, [2.042, 1.827, 1.002], 1, { obstacle: true }),
  "furn-shelf": prop("furn-shelf", "furniture", FURN, [2, 0.818, 0.5], 1, { obstacle: true }),
  "furn-table": prop("furn-table", "furniture", FURN, [2, 1, 2], 1, { obstacle: true }),
  "furn-chair": prop("furn-chair", "furniture", FURN, [0.75, 1.258, 0.845], 1),
  "furn-rug": prop("furn-rug", "furniture", FURN, [3, 0.1, 2], 1),
  "furn-frame": prop("furn-frame", "furniture", FURN, [1.01, 1.2, 0.2], 1),
  "furn-frame-b": prop("furn-frame-b", "furniture", FURN, [2, 1.2, 0.2], 1),
  "furn-books": prop("furn-books", "furniture", FURN, [0.78, 0.5, 0.365], 1),
  "furn-book": prop("furn-book", "furniture", FURN, [0.26, 0.5, 0.365], 1),
  "furn-armchair": prop("furn-armchair", "furniture", FURN, [1.8, 1.224, 1.6], 1, { obstacle: true }),
  "furn-couch": prop("furn-couch", "furniture", FURN, [3, 1.224, 1.6], 1, { obstacle: true }),
  "furn-bed": prop("furn-bed", "furniture", FURN, [3.1, 1, 3], 1, { obstacle: true }),

  "rest-counter": prop("rest-counter", "restaurant", REST, [2.006, 2.095, 2.263], 1, { obstacle: true }),
  "rest-table": prop("rest-table", "restaurant", REST, [3, 1.857, 3], 0.85, { obstacle: true }),
  "rest-chair": prop("rest-chair", "restaurant", REST, [0.75, 1.208, 0.796], 1),
  "rest-crate": prop("rest-crate", "restaurant", REST, [2, 0.8, 2], 0.7, { obstacle: true }),
  "rest-pot": prop("rest-pot", "restaurant", REST, [1.4, 0.516, 1], 1),
  "rest-dinner": prop("rest-dinner", "restaurant", REST, [1.037, 0.908, 0.95], 0.7),
  "rest-jar": prop("rest-jar", "restaurant", REST, [0.5, 0.65, 0.5], 1),
  "rest-oven": prop("rest-oven", "restaurant", REST, [2, 1.2, 2.288], 1, { obstacle: true, lantern: true }),
  "rest-wall": prop("rest-wall", "restaurant", REST, [4.005, 4, 2.912], 1, { obstacle: true }),
  "rest-door": prop("rest-door", "restaurant", REST, [4, 4, 0.5], 1, { obstacle: true }),
  "rest-cabinet": prop("rest-cabinet", "restaurant", REST, [2, 2, 1.042], 1, { obstacle: true }),
  "rest-bowl": prop("rest-bowl", "restaurant", REST, [0.95, 0.3, 0.95], 1),
  "rest-stew": prop("rest-stew", "restaurant", REST, [0.785, 0.25, 0.785], 1),
  "rest-plate": prop("rest-plate", "restaurant", REST, [0.95, 0.1, 0.95], 1),
  "rest-pot-stew": prop("rest-pot-stew", "restaurant", REST, [0.737, 0.25, 0.737], 1),
  "rest-crate-potatoes": prop("rest-crate-potatoes", "restaurant", REST, [2, 0.966, 2], 0.7, { obstacle: true }),
  "rest-stool": prop("rest-stool", "restaurant", REST, [0.75, 0.5, 0.75], 1),

  "pir-dock": prop("pir-dock", "pirate", PIR, [2.5, 1.312, 2.513], 1, { walkable: true }),
  "pir-dock-small": prop("pir-dock-small", "pirate", PIR, [1.9, 1.312, 2.512], 1, { walkable: true }),
  "pir-planks": prop("pir-planks", "pirate", PIR, [1.894, 0.428, 2.702], 1, { walkable: true }),
  "pir-platform": prop("pir-platform", "pirate", PIR, [2.5, 0.928, 2.513], 1, { walkable: true }),
  "pir-ship": prop("pir-ship", "pirate", PIR, [4.8, 9.964, 10.6], 1, { obstacle: true }),
  "pir-ship-small": prop("pir-ship-small", "pirate", PIR, [4.8, 9.964, 8.8], 1, { obstacle: true }),
  "pir-ferry": prop("pir-ferry", "pirate", PIR, [4.8, 9.964, 8.8], 1, { obstacle: true }),
  "pir-row": prop("pir-row", "pirate", PIR, [2.749, 0.848, 2.852], 1),
  "pir-row-small": prop("pir-row-small", "pirate", PIR, [2.749, 0.848, 2.372], 1),
  "pir-ropes": prop("pir-ropes", "pirate", PIR, [4.386, 7.888, 2.349], 0.55),
  "pir-mast": prop("pir-mast", "pirate", PIR, [4.386, 7.864, 1.74], 0.45),
  "pir-crate": prop("pir-crate", "pirate", PIR, [1.078, 0.77, 1.309], 1, { obstacle: true }),
  "pir-barrel": prop("pir-barrel", "pirate", PIR, [1.336, 1.229, 1.336], 1, { obstacle: true }),
  "pir-fence": prop("pir-fence", "pirate", PIR, [2.5, 2.2, 2.5], 1, { obstacle: true }),
  "pir-chest": prop("pir-chest", "pirate", PIR, [1.275, 1.348, 1.314], 1, { obstacle: true }),
  "pir-rocks": prop("pir-rocks", "pirate", PIR, [5.113, 2.898, 4.387], 0.38, { obstacle: true }),
  "pir-rocks-b": prop("pir-rocks-b", "pirate", PIR, [4.437, 3.655, 4.705], 0.34, { obstacle: true }),
  "pir-grass": prop("pir-grass", "pirate", PIR, [1.313, 0.471, 1.271], 1.4),
  "pir-sand": prop("pir-sand", "pirate", PIR, [7.736, 0.25, 6.036], 0.42),

  "town-lantern": prop("town-lantern", "town", TOWN, [0.216, 1.556, 0.224], 1.25, { lantern: true }),
  "town-stall": prop("town-stall", "town", TOWN, [1, 1.237, 1], STALL_SCALE, { obstacle: true }),
  "town-stall-green": prop("town-stall-green", "town", TOWN, [1, 1.237, 1], STALL_SCALE, { obstacle: true }),
  "town-stall-bench": prop("town-stall-bench", "town", TOWN, [0.26, 0.226, 0.94], STALL_SCALE),
  "town-cart": prop("town-cart", "town", TOWN, [0.893, 0.861, 1.39], 2, { obstacle: true }),
  "town-planks": prop("town-planks", "town", TOWN, [1, 0.06, 1], TOWN_SCALE, { walkable: true }),
  "town-fence": prop("town-fence", "town", TOWN, [0.075, 0.38, 1], TOWN_SCALE, { obstacle: true }),
  "town-banner": prop("town-banner", "town", TOWN, [0.05, 0.839, 0.5], 2.2),
  "town-wall-door": prop("town-wall-door", "town", TOWN, [0.1, 1, 1], 3.4, { obstacle: true }),
  "town-wall-window": prop("town-wall-window", "town", TOWN, [0.1, 1, 1], 3.4, { obstacle: true }),
  "town-wall": prop("town-wall", "town", TOWN, [0.1, 1, 1], 3.4, { obstacle: true }),
  "town-roof": prop("town-roof", "town", TOWN, [1.1, 0.571, 1.071], 3.4),
  "town-fountain": prop("town-fountain", "town", TOWN, [2, 0.28, 2], 1.7, { obstacle: true }),
  "town-tree": prop("town-tree", "town", TOWN, [1.019, 2.751, 1.019], 1.8, { obstacle: true }),
  "town-pillar": prop("town-pillar", "town", TOWN, [0.16, 1, 0.16], 2.4, { obstacle: true }),
  "town-stairs": prop("town-stairs", "town", TOWN, [1.02, 1.445, 0.5], 2, { walkable: true }),
  "town-road": prop("town-road", "town", TOWN, [1, 0.025, 1], TOWN_SCALE, { walkable: true }),
  "town-road-edge": prop("town-road-edge", "town", TOWN, [1, 0.05, 1], TOWN_SCALE),
  "town-hedge": prop("town-hedge", "town", TOWN, [0.25, 0.25, 1], 2.4, { obstacle: true }),
  "town-rock": prop("town-rock", "town", TOWN, [1.093, 1.02, 1.567], 1.3, { obstacle: true }),
  "town-tree-b": prop("town-tree-b", "town", TOWN, [1.023, 2.973, 1.023], 1.7, { obstacle: true }),

  "fx-lantern-string": prop("fx-lantern-string", "fx", null, [1, 0.2, 0.2], 1, { lantern: true }),
  "fx-net": prop("fx-net", "fx", null, [2.4, 1.6, 0.08], 1),
  "fx-orrery": prop("fx-orrery", "fx", null, [1.8, 1.7, 1.8], 1, { obstacle: true, lantern: true }),
  "fx-hearth": prop("fx-hearth", "fx", null, [1.8, 1.6, 0.9], 1, { obstacle: true, lantern: true }),
  "fx-chandelier": prop("fx-chandelier", "fx", null, [1.4, 1.1, 1.4], 1, { lantern: true }),
  "fx-tankard": prop("fx-tankard", "fx", null, [0.22, 0.28, 0.28], 1),
  "fx-bread": prop("fx-bread", "fx", null, [0.42, 0.16, 0.22], 1),
  "fx-treaty-stone": prop("fx-treaty-stone", "fx", null, [0.72, 1.85, 0.38], 1, { obstacle: true }),
  "fx-coral-shrine": prop("fx-coral-shrine", "fx", null, [2.4, 2.6, 2.4], 1, { obstacle: true, lantern: true }),
  "fx-winch": prop("fx-winch", "fx", null, [1.6, 1.7, 1.1], 1, { obstacle: true }),
  "fx-mooring": prop("fx-mooring", "fx", null, [0.42, 0.72, 0.42], 1),
  "fx-pool": prop("fx-pool", "fx", null, [3.4, 0.28, 3.4], 1, { obstacle: true }),
  "fx-press": prop("fx-press", "fx", null, [1.6, 1.8, 1.4], 1, { obstacle: true }),
}

export const PROP_PACK_URLS = [HEX, DUN, PIR, TOWN, FURN, REST] as const

export function getProp(modelId: string): PropDef {
  const def = PROP_REGISTRY[modelId]
  if (!def) throw new Error(`Unknown prop modelId: ${modelId}`)
  return def
}

export function propScale(modelId: string, placementScale = 1): number {
  return getProp(modelId).defaultScale * placementScale
}

export function propWorldSize(modelId: string, placementScale = 1): [number, number, number] {
  const def = getProp(modelId)
  const s = def.defaultScale * placementScale
  return [def.nativeSize[0] * s, def.nativeSize[1] * s, def.nativeSize[2] * s]
}

export function packsForModelIds(modelIds: Iterable<string>): string[] {
  const urls = new Set<string>()
  for (const id of modelIds) {
    const url = getProp(id).url
    if (url) urls.add(url)
  }
  return [...urls]
}
