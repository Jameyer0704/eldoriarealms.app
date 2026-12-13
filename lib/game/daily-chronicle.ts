import {
  CUSTOM_COMPANIONS,
  CUSTOM_SETTINGS,
  premiseDecision,
  type CustomCompanionId,
  type CustomSettingId,
  type CustomWorldSeed,
} from "@/lib/game/custom-world"

export interface DailyChronicle {
  id: string
  title: string
  tagline: string
  settingId: CustomSettingId
  companionId: CustomCompanionId
  premise: string
}

export interface DailyChronicleView extends DailyChronicle {
  settingLabel: string
  companionLabel: string
  badge: string
  utcDate: string
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const
const MS_PER_DAY = 86_400_000

export const DAILY_CHRONICLES: readonly DailyChronicle[] = [
  {
    id: "gate-banner",
    title: "The Banner Torn Down",
    tagline: "The gate is open for one day, and the captain will not name the banner.",
    settingId: "high-fantasy-kingdom",
    companionId: "rival-knight",
    premise:
      "The High Kingdom gate is open for one day, and Sir Calder Voss is waiting where a banner was torn down overnight.",
  },
  {
    id: "midnight-card",
    title: "The Midnight Name Card",
    tagline: "An empty chair at the high table has your name on it.",
    settingId: "gothic-court",
    companionId: "velvet-spy",
    premise:
      "A masked court expects you at midnight, and Ilyra Quinn brought a different story than the one the court prepared.",
  },
  {
    id: "unlisted-lesson",
    title: "The Lesson Not on the Slate",
    tagline: "Your seat is the only one with a sealed note.",
    settingId: "arcane-academy",
    companionId: "brooding-mage",
    premise:
      "The academy bell rings for a lesson that is not on the slate, and Maeve Quill says not to touch the sealed note.",
  },
  {
    id: "last-skiff",
    title: "The Last Skiff",
    tagline: "The tide turns in an hour, and your pack is already aboard.",
    settingId: "pirate-archipelago",
    companionId: "oathbound-guardian",
    premise:
      "The tide turns in an hour. Captain Oren stands by the only skiff still tied to the pier, and your pack is already in it.",
  },
  {
    id: "saved-chair",
    title: "The Saved Chair",
    tagline: "Supper is set, and a stranger's cloak is on your seat.",
    settingId: "cozy-village",
    companionId: "warm-innkeeper",
    premise:
      "The village green is set for supper. Hobb Merrin saved you a chair, and a stranger's cloak is folded on it.",
  },
  {
    id: "two-trails",
    title: "Two Trails in Warm Ash",
    tagline: "The wind will erase both trails before full dark.",
    settingId: "ashen-frontier",
    companionId: "rogue-scholar",
    premise:
      "Ash on the Marches is still warm. Nim Ash has found tracks that lead two ways, and the wind will erase both before full dark.",
  },
  {
    id: "unspoken-oath",
    title: "The Unspoken Oath",
    tagline: "The guardian will walk you out and will not say why.",
    settingId: "high-fantasy-kingdom",
    companionId: "oathbound-guardian",
    premise:
      "Captain Oren meets you inside the High Kingdom gate and says the oath is to walk you out, not to explain the missing banner.",
  },
  {
    id: "rival-at-court",
    title: "A Rival at the Moon Court",
    tagline: "The knight thinks the court will shut the gate on the wrong name.",
    settingId: "gothic-court",
    companionId: "rival-knight",
    premise:
      "Sir Calder Voss is already in the Moon Court, convinced they will shut the gate on the wrong name, and the empty chair is still yours.",
  },
  {
    id: "catalog-page",
    title: "The Page Not in the Catalog",
    tagline: "Someone added a page to the academy catalog for you.",
    settingId: "arcane-academy",
    companionId: "rogue-scholar",
    premise:
      "Nim Ash slides you a page that is not in the academy catalog and says someone added it for you before the bell.",
  },
  {
    id: "cider-and-trouble",
    title: "Cider and Trouble",
    tagline: "The cider is warm. The trouble at the green is warmer.",
    settingId: "cozy-village",
    companionId: "velvet-spy",
    premise:
      "Ilyra Quinn takes the chair beside you on the village green and says the court already has a story for you. The cider is still warm.",
  },
  {
    id: "tide-oath",
    title: "An Oath on the Tide",
    tagline: "The innkeeper packed the skiff and will not say who paid.",
    settingId: "pirate-archipelago",
    companionId: "warm-innkeeper",
    premise:
      "Hobb Merrin has the only skiff ready on the Shattered Isles and a warm flask in the bow. The tide will not wait for the argument.",
  },
  {
    id: "mage-in-the-ash",
    title: "The Ward in the Ash",
    tagline: "The mage felt something break, and the tracks still lead two ways.",
    settingId: "ashen-frontier",
    companionId: "brooding-mage",
    premise:
      "Maeve Quill stands in the warm ash and says she felt the ward break. The tracks lead two ways, and full dark is close.",
  },
  {
    id: "empty-chair-favor",
    title: "The Empty Chair's Favor",
    tagline: "The innkeeper saved you a seat at a court that does not save seats.",
    settingId: "gothic-court",
    companionId: "warm-innkeeper",
    premise:
      "Hobb Merrin has kept the empty chair at the Moon Court for you, with a cup that is still warm and a name card you did not write.",
  },
  {
    id: "spy-and-slate",
    title: "A Different Lesson",
    tagline: "The spy has a second story for the sealed note on your desk.",
    settingId: "arcane-academy",
    companionId: "velvet-spy",
    premise:
      "Ilyra Quinn is at your academy desk before the bell. The sealed note is real, and she says the court already wrote the wrong lesson for it.",
  },
]

const SETTING_BY_ID = new Map(CUSTOM_SETTINGS.map((row) => [row.id, row]))
const COMPANION_BY_ID = new Map(CUSTOM_COMPANIONS.map((row) => [row.id, row]))

export function chronicleIndex(now: Date): number {
  const day = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / MS_PER_DAY)
  return ((day % DAILY_CHRONICLES.length) + DAILY_CHRONICLES.length) % DAILY_CHRONICLES.length
}

export function utcDateBadge(now: Date): string {
  return `${WEEKDAYS[now.getUTCDay()]} · ${now.getUTCDate()} ${MONTHS[now.getUTCMonth()]}`
}

export function chronicleForInstant(now: Date): DailyChronicleView {
  const row = DAILY_CHRONICLES[chronicleIndex(now)]
  const setting = SETTING_BY_ID.get(row.settingId)
  const companion = COMPANION_BY_ID.get(row.companionId)
  if (!setting || !companion) {
    throw new Error("DAILY_CHRONICLE_CATALOG")
  }
  return {
    ...row,
    settingLabel: setting.label,
    companionLabel: companion.label,
    badge: utcDateBadge(now),
    utcDate: now.toISOString().slice(0, 10),
  }
}

export function chronicleSeed(
  view: Pick<DailyChronicleView, "settingId" | "companionId" | "premise">,
): CustomWorldSeed {
  return {
    settingId: view.settingId,
    companionId: view.companionId,
    premise: view.premise,
  }
}

export function dailyChronicleProblems(): string[] {
  const problems: string[] = []
  if (DAILY_CHRONICLES.length !== 14) problems.push("length")
  const ids = new Set<string>()
  for (const row of DAILY_CHRONICLES) {
    if (ids.has(row.id)) problems.push(`duplicate ${row.id}`)
    ids.add(row.id)
    if (!/^[a-z0-9-]{1,40}$/.test(row.id)) problems.push(`id ${row.id}`)
    if (row.title.trim().length < 2 || row.title.length > 80) problems.push(`title ${row.id}`)
    if (row.tagline.trim().length < 8 || row.tagline.length > 120) problems.push(`tagline ${row.id}`)
    const decided = premiseDecision(row.premise)
    if (decided.blocked || decided.premise !== row.premise) problems.push(`premise ${row.id}`)
    const setting = SETTING_BY_ID.get(row.settingId)
    const companion = COMPANION_BY_ID.get(row.companionId)
    if (!setting || !companion) problems.push(`pair ${row.id}`)
  }
  return problems
}