function asRecord(memory: unknown): Record<string, unknown> {
  if (memory && typeof memory === "object") return memory as Record<string, unknown>
  return {}
}

export function readGrantedQuestRewardKeys(memory: unknown): ReadonlySet<string> {
  const raw = asRecord(memory).grantedQuestRewardKeys
  if (!Array.isArray(raw)) return new Set()
  return new Set(raw.filter((k): k is string => typeof k === "string" && k.length > 0))
}

export function recordGrantedQuestRewardKeys(
  memory: unknown,
  keys: Iterable<string>,
): Record<string, unknown> {
  const base = asRecord(memory)
  const merged = new Set(readGrantedQuestRewardKeys(base))
  for (const key of keys) merged.add(key)
  return { ...base, grantedQuestRewardKeys: [...merged] }
}

export function filterUngrantedKeys<T extends { grantKey: string }>(
  granted: ReadonlySet<string>,
  rows: T[],
): T[] {
  return rows.filter((row) => !granted.has(row.grantKey))
}

export function settleQuestTurnGrants<
  C extends { grantKey: string },
  I extends { grantKey: string },
>(
  memory: unknown,
  grants: { completions: C[]; itemAwards: I[] },
): {
  grantedQuestRewardKeys?: string[]
  completions: C[]
  itemAwards: I[]
} {
  const granted = readGrantedQuestRewardKeys(memory)
  const completions = filterUngrantedKeys(granted, grants.completions)
  const itemAwards = filterUngrantedKeys(granted, grants.itemAwards)
  const newKeys = [...completions.map((c) => c.grantKey), ...itemAwards.map((i) => i.grantKey)]
  if (!newKeys.length) return { completions, itemAwards }
  const withKeys = recordGrantedQuestRewardKeys(memory, newKeys)
  const keys = withKeys.grantedQuestRewardKeys
  return {
    grantedQuestRewardKeys: Array.isArray(keys) ? keys.filter((k): k is string => typeof k === "string") : [],
    completions,
    itemAwards,
  }
}