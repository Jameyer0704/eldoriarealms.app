export type ExplorePersistedState = {
  pos: Record<string, { x: number; y: number; facing?: "left" | "right" }>
  shops: Record<string, unknown>
  takenLoot: string[]
  mode: "explore" | "read" | "text"
}

const DEFAULT: ExplorePersistedState = {
  pos: {},
  shops: {},
  takenLoot: [],
  mode: "explore",
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function parseExploreState(raw: unknown): ExplorePersistedState {
  if (!isRecord(raw)) return { ...DEFAULT, pos: {}, shops: {}, takenLoot: [] }

  const pos: ExplorePersistedState["pos"] = {}
  if (isRecord(raw.pos)) {
    for (const [locId, pt] of Object.entries(raw.pos)) {
      if (!isRecord(pt)) continue
      if (typeof pt.x !== "number" || typeof pt.y !== "number") continue
      pos[locId] = {
        x: pt.x,
        y: pt.y,
        ...(pt.facing === "left" || pt.facing === "right" ? { facing: pt.facing } : {}),
      }
    }
  }

  const shops = isRecord(raw.shops) ? { ...raw.shops } : {}

  const takenLoot: string[] = []
  if (Array.isArray(raw.takenLoot)) {
    for (const id of raw.takenLoot) if (typeof id === "string") takenLoot.push(id)
  }

  const mode =
    raw.mode === "read" || raw.mode === "text" || raw.mode === "explore" ? raw.mode : DEFAULT.mode

  return { pos, shops, takenLoot, mode }
}