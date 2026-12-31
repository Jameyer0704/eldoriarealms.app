import type { LevelDef } from "@/lib/world3d/types"

/** Greybox props use the `greybox-` prefix. Authored E3 levels use kit model ids. */
export function isGreyboxLevel(level: LevelDef): boolean {
  return level.props.length === 0 || level.props.every((prop) => prop.modelId.startsWith("greybox-"))
}
