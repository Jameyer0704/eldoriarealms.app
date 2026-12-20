/** Five schools of Eldoria magic (Wren spec §2). */
export type MagicSchool =
  | "tidecraft"
  | "starweaving"
  | "emberforging"
  | "veilcraft"
  | "oathbinding"

export const MAGIC_SCHOOLS: MagicSchool[] = [
  "tidecraft",
  "starweaving",
  "emberforging",
  "veilcraft",
  "oathbinding",
]

export type MagicStat = "int" | "wis" | "cha" | "str"

export interface MagicSchoolDef {
  id: MagicSchool
  name: string
  vibe: string
  primaryStat: MagicStat
}

export const SCHOOL_DEFS: Record<MagicSchool, MagicSchoolDef> = {
  tidecraft: {
    id: "tidecraft",
    name: "Tidecraft",
    vibe: "Water, mist, harbor bells, reflections, hidden crossings",
    primaryStat: "wis",
  },
  starweaving: {
    id: "starweaving",
    name: "Starweaving",
    vibe: "Divination, illusions, time-echoes, revealing erased names",
    primaryStat: "int",
  },
  emberforging: {
    id: "emberforging",
    name: "Emberforging",
    vibe: "Flame, weapon wards, molten chains, fierce protection",
    primaryStat: "cha",
  },
  veilcraft: {
    id: "veilcraft",
    name: "Veilcraft",
    vibe: "Shadows, whispered secrets, glamour, nerve-wracking charm",
    primaryStat: "cha",
  },
  oathbinding: {
    id: "oathbinding",
    name: "Oathbinding",
    vibe: "Vows, protective shields, healing touch, soul-tethers",
    primaryStat: "wis",
  },
}

export const DEFAULT_MAGIC_AFFINITY: MagicSchool = "tidecraft"

export function normalizeMagicAffinity(raw: unknown): MagicSchool {
  if (typeof raw === "string" && (MAGIC_SCHOOLS as string[]).includes(raw)) {
    return raw as MagicSchool
  }
  return DEFAULT_MAGIC_AFFINITY
}