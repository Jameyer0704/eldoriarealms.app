/**
 * Canonical location ids are hyphenated (`loc-lantern-lark`).
 * Underscore ids (`loc_lantern_lark`) are accepted as aliases.
 */

const LOC_PREFIX = /^loc[-_]/i

export function canonicalLocationId(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed || !LOC_PREFIX.test(trimmed)) return undefined
  return trimmed.toLowerCase().replaceAll("_", "-")
}

export function aliasLocationId(raw: string | null | undefined): string | undefined {
  const canonical = canonicalLocationId(raw)
  return canonical ? canonical.replaceAll("-", "_") : undefined
}

export function sameLocationId(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = canonicalLocationId(a)
  const right = canonicalLocationId(b)
  return Boolean(left && right && left === right)
}

export function lookupByLocationId<T>(
  table: Record<string, T> | undefined,
  id: string | null | undefined,
): T | undefined {
  if (!table || !id) return undefined
  if (table[id] !== undefined) return table[id]
  const canonical = canonicalLocationId(id)
  if (canonical && table[canonical] !== undefined) return table[canonical]
  const alias = aliasLocationId(id)
  if (alias && table[alias] !== undefined) return table[alias]
  return undefined
}
