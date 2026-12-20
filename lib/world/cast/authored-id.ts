import { resolveCastNpcId } from "./content-ids"
import { castLeadByNormalizedName } from "./leads"
import { NON_ROMANCE_CAST_NPCS } from "./non-romance-npcs"

/** Packs also use full names where the registry uses a region or a short surname. */
export function authoredNpcId(id: string): string {
  const key = id.trim()
  if (!/^[a-z][a-z0-9_-]*$/.test(key)) return key
  const resolved = resolveCastNpcId(key)
  if (typeof resolved === "string" && resolved !== key) return resolved
  const name = key.replace(/[-_]/g, " ")
  return (
    castLeadByNormalizedName(name)?.id ??
    NON_ROMANCE_CAST_NPCS.find((npc) => npc.name.toLowerCase() === name)?.id ??
    key.replace(/-/g, "_")
  )
}
