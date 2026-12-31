export const QUICK_GLANCE_CAP = 6
export const QUICK_GLANCE_NAME_MAX = 48
export const QUICK_GLANCE_LINE_MAX = 96

export interface QuickGlanceQuest {
  title: string
  objective: string
  line: string
}

export interface QuickGlanceAction {
  id: string
  kind: "item" | "spell"
  label: string
  prefill: string
}

export interface QuickGlanceModel {
  quest: QuickGlanceQuest | null
  actions: QuickGlanceAction[]
}

export interface QuickGlanceItem {
  id: string
  item_name: string
  item_type: string
  quantity: number
  is_equipped: boolean
}

type QuestRow = {
  id?: string
  title?: string
  kind?: string
  status?: string
  objectives?: { text?: string; done?: boolean }[]
}

function collapseWs(value: unknown, max: number): string {
  const t = String(value ?? "").replace(/\s+/g, " ").trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1).trim()}…`
}

function glanceLabel(raw: string): string | null {
  let t = raw.replace(/[\u0000-\u001f\u007f]/g, " ")
  t = t.replace(/\s+/g, " ").trim()
  if (!t) return null
  if (t.length <= QUICK_GLANCE_NAME_MAX) return t
  let cut = t.slice(0, QUICK_GLANCE_NAME_MAX - 1).trimEnd()
  const space = cut.lastIndexOf(" ")
  if (space > 24) cut = cut.slice(0, space)
  return cut
}

export function itemPrefill(name: string): string {
  return `I use ${name} to `
}

export function spellPrefill(name: string): string {
  return `I cast ${name} at `
}

function pickQuest(memory: { quests?: QuestRow[] } | null | undefined): QuickGlanceQuest | null {
  const rawQuests = memory?.quests
  const quests = (Array.isArray(rawQuests) ? rawQuests : []).filter(
    (q) => q && typeof q === "object" && q.status === "active" && (q.kind === "main" || q.kind === "side"),
  )
  if (quests.length === 0) return null
  quests.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "main" ? -1 : 1
    return (a.title ?? "").localeCompare(b.title ?? "")
  })
  const q = quests[0]!
  const title = collapseWs(String(q.title ?? "Quest"), 80)
  const objectives = Array.isArray(q.objectives) ? q.objectives : []
  const open = objectives.find((o) => o && o.done !== true)
  const objective = open?.text
    ? collapseWs(open.text, 120)
    : objectives.length > 0
      ? collapseWs(objectives[objectives.length - 1]!.text ?? "", 120)
      : ""
  const line = collapseWs(objective ? `${title} — ${objective}` : title, QUICK_GLANCE_LINE_MAX)
  return { title, objective, line }
}

function isConsumableType(type: unknown): boolean {
  if (typeof type !== "string") return false
  const t = type.trim().toLowerCase()
  return t === "potion" || t === "consumable"
}

function pushItem(
  actions: QuickGlanceAction[],
  seenIds: Set<string>,
  seenLabels: Set<string>,
  item: QuickGlanceItem | null | undefined,
): void {
  if (!item || typeof item !== "object") return
  if (typeof item.id !== "string" || !item.id) return
  if (actions.length >= QUICK_GLANCE_CAP || seenIds.has(item.id)) return
  if (typeof item.quantity !== "number" || !(item.quantity > 0)) return
  if (typeof item.item_name !== "string") return
  const label = glanceLabel(item.item_name)
  if (!label) return
  const labelKey = label.toLowerCase()
  if (seenLabels.has(labelKey)) return
  seenIds.add(item.id)
  seenLabels.add(labelKey)
  actions.push({
    id: item.id,
    kind: "item",
    label,
    prefill: itemPrefill(label),
  })
}

function pushSpell(
  actions: QuickGlanceAction[],
  seenSpell: Set<string>,
  raw: unknown,
): void {
  if (actions.length >= QUICK_GLANCE_CAP) return
  if (typeof raw !== "string") return
  const label = glanceLabel(raw)
  if (!label) return
  const key = label.toLowerCase()
  if (seenSpell.has(key)) return
  seenSpell.add(key)
  actions.push({
    id: `spell:${key}`,
    kind: "spell",
    label,
    prefill: spellPrefill(label),
  })
}

export function buildQuickGlance(input: {
  memory: { quests?: QuestRow[] } | null | undefined
  items: readonly QuickGlanceItem[]
  spells: readonly unknown[]
}): QuickGlanceModel {
  const quest = pickQuest(input.memory)
  const actions: QuickGlanceAction[] = []
  const seenIds = new Set<string>()
  const seenLabels = new Set<string>()
  const seenSpells = new Set<string>()
  const items = Array.isArray(input.items) ? input.items : []
  const spells = Array.isArray(input.spells) ? input.spells : []

  for (const item of items) {
    if (item?.is_equipped) pushItem(actions, seenIds, seenLabels, item)
  }
  for (const item of items) {
    if (isConsumableType(item?.item_type)) pushItem(actions, seenIds, seenLabels, item)
  }
  for (const spell of spells) {
    pushSpell(actions, seenSpells, spell)
  }
  for (const item of items) {
    pushItem(actions, seenIds, seenLabels, item)
  }

  return { quest, actions }
}