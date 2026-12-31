import type { AudioClip, AudioMood, FootstepSurface, LocationAudioDef } from "./types"

export const MOODS = ["explore", "tense", "combat", "romance", "victory"] as const
export const SURFACES = ["wood", "cobble", "dirt"] as const

const KENNEY_RPG = "https://kenney.nl/assets/rpg-audio"
const KENNEY_UI = "https://kenney.nl/assets/ui-audio"
const KENNEY_INTERFACE = "https://kenney.nl/assets/interface-sounds"
const KENNEY_IMPACT = "https://kenney.nl/assets/impact-sounds"
const OGA_EXPLORE = "https://opengameart.org/content/medieval-exploration"
const OGA_MARKET = "https://opengameart.org/content/medieval-market-day"
const OGA_TAVERN = "https://opengameart.org/content/medieval-the-old-tower-inn"
const OGA_BARD = "https://opengameart.org/content/medieval-the-bards-tale"
const OGA_DEFEAT = "https://opengameart.org/content/medieval-defeat-theme"
const OGA_BATTLE = "https://opengameart.org/content/medieval-battle"
const OGA_VICTORY = "https://opengameart.org/content/medieval-victory-theme"
const OGA_WAVES = "https://opengameart.org/content/sea-and-river-wave-sounds"
const OGA_FIRE = "https://opengameart.org/content/fireplace-sound-loop"
const OGA_RAIN = "https://opengameart.org/content/rain-gutter-loop"
const OGA_WIND = "https://opengameart.org/content/wind1"
const OGA_TINY = "https://opengameart.org/content/fantasy-sound-effects-tinysized-sfx"
const OGA_RPG80 = "https://opengameart.org/content/80-cc0-rpg-sfx"
const OGA_DICE = "https://opengameart.org/content/2-dice-roll-29-throws"
const OGA_STEPS = "https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud"
const FS_GULLS = "https://freesound.org/people/Further_Roman/sounds/208074/"
const FS_MARKET = "https://freesound.org/people/camdenavenue/sounds/853387/"
const FS_TAVERN = "https://freesound.org/people/richwise/sounds/497421/"
const FS_ARCHIVE = "https://freesound.org/people/kyles/sounds/406497/"

function clip(
  id: string,
  path: string,
  bus: AudioClip["bus"],
  loop: boolean,
  firstLoad: boolean,
  gain: number,
  sourceUrl: string,
): AudioClip {
  return { id, path, bus, loop, firstLoad, gain, sourceUrl }
}

export const AUDIO_CLIPS: readonly AudioClip[] = [
  clip("music-explore-harbor", "music/explore-harbor", "music", true, true, 0.72, OGA_EXPLORE),
  clip("music-explore-market", "music/explore-market", "music", true, false, 0.72, OGA_MARKET),
  clip("music-explore-tavern", "music/explore-tavern", "music", true, false, 0.7, OGA_TAVERN),
  clip("music-explore-archive", "music/explore-archive", "music", true, false, 0.62, OGA_EXPLORE),
  clip("music-explore-manor", "music/explore-manor", "music", true, false, 0.68, OGA_BARD),
  clip("music-explore-observatory", "music/explore-observatory", "music", true, false, 0.7, OGA_EXPLORE),
  clip("music-tense", "music/tense", "music", true, false, 0.7, OGA_DEFEAT),
  clip("music-combat", "music/combat", "music", true, false, 0.78, OGA_BATTLE),
  clip("music-romance", "music/romance", "music", true, false, 0.68, OGA_BARD),
  clip("music-victory", "music/victory", "music", true, false, 0.76, OGA_VICTORY),
  clip("harbor-water", "ambient/harbor-water", "ambient", true, true, 0.55, OGA_WAVES),
  clip("harbor-gulls", "ambient/harbor-gulls", "ambient", true, true, 0.38, FS_GULLS),
  clip("market-crowd", "ambient/market-crowd", "ambient", true, false, 0.5, FS_MARKET),
  clip("tavern-chatter", "ambient/tavern-chatter", "ambient", true, false, 0.48, FS_TAVERN),
  clip("tavern-fire", "ambient/tavern-fire", "ambient", true, false, 0.42, OGA_FIRE),
  clip("archive-hush", "ambient/archive-hush", "ambient", true, false, 0.4, FS_ARCHIVE),
  clip("manor-rain", "ambient/manor-rain", "ambient", true, false, 0.52, OGA_RAIN),
  clip("observatory-wind", "ambient/observatory-wind", "ambient", true, false, 0.5, OGA_WIND),
  clip("bridge-water", "ambient/bridge-water", "ambient", true, false, 0.5, OGA_WAVES),
  clip("ui-page", "sfx/ui/page", "sfx", false, true, 0.7, KENNEY_RPG),
  clip("ui-parchment", "sfx/ui/parchment", "sfx", false, true, 0.7, OGA_TINY),
  clip("ui-click", "sfx/ui/click", "sfx", false, true, 0.65, KENNEY_UI),
  clip("ui-choice", "sfx/ui/choice", "sfx", false, true, 0.7, KENNEY_INTERFACE),
  clip("ui-dice", "sfx/ui/dice", "sfx", false, true, 0.8, OGA_DICE),
  clip("ui-gold", "sfx/ui/gold", "sfx", false, true, 0.75, KENNEY_RPG),
  clip("ui-quest", "sfx/ui/quest", "sfx", false, true, 0.72, KENNEY_INTERFACE),
  clip("combat-sword-hit", "sfx/combat/sword-hit", "sfx", false, true, 0.85, OGA_TINY),
  clip("combat-sword-hit-2", "sfx/combat/sword-hit-2", "sfx", false, true, 0.85, OGA_TINY),
  clip("combat-bow", "sfx/combat/bow", "sfx", false, true, 0.8, OGA_TINY),
  clip("combat-bow-whoosh", "sfx/combat/bow-whoosh", "sfx", false, true, 0.7, OGA_TINY),
  clip("combat-spell", "sfx/combat/spell", "sfx", false, true, 0.8, OGA_RPG80),
  clip("combat-spell-2", "sfx/combat/spell-2", "sfx", false, true, 0.8, OGA_RPG80),
  clip("combat-block", "sfx/combat/block", "sfx", false, true, 0.82, OGA_TINY),
  clip("combat-hurt", "sfx/combat/hurt", "sfx", false, true, 0.8, OGA_RPG80),
  clip("combat-death", "sfx/combat/death", "sfx", false, true, 0.85, OGA_RPG80),
  clip("combat-victory-sting", "sfx/combat/victory-sting", "sfx", false, true, 0.8, OGA_VICTORY),
  clip("footstep-wood-1", "sfx/footsteps/wood-1", "sfx", false, true, 0.55, OGA_STEPS),
  clip("footstep-wood-2", "sfx/footsteps/wood-2", "sfx", false, false, 0.55, OGA_STEPS),
  clip("footstep-wood-3", "sfx/footsteps/wood-3", "sfx", false, false, 0.55, OGA_STEPS),
  clip("footstep-cobble-1", "sfx/footsteps/cobble-1", "sfx", false, true, 0.55, OGA_STEPS),
  clip("footstep-cobble-2", "sfx/footsteps/cobble-2", "sfx", false, false, 0.5, KENNEY_IMPACT),
  clip("footstep-cobble-3", "sfx/footsteps/cobble-3", "sfx", false, false, 0.5, KENNEY_IMPACT),
  clip("footstep-dirt-1", "sfx/footsteps/dirt-1", "sfx", false, true, 0.55, OGA_STEPS),
  clip("footstep-dirt-2", "sfx/footsteps/dirt-2", "sfx", false, false, 0.55, OGA_STEPS),
  clip("footstep-dirt-3", "sfx/footsteps/dirt-3", "sfx", false, false, 0.55, OGA_TINY),
]

const CLIP_BY_ID = new Map(AUDIO_CLIPS.map((entry) => [entry.id, entry]))

export const FIRST_LOAD_CLIP_IDS: readonly string[] = AUDIO_CLIPS.filter((entry) => entry.firstLoad).map(
  (entry) => entry.id,
)

export const LOCATION_AUDIO: Record<string, LocationAudioDef> = {
  "loc-harbor-docks": {
    locationId: "loc-harbor-docks",
    aliases: ["harbor", "harbor-docks", "docks", "loc_harbor_docks"],
    exploreMusic: "music-explore-harbor",
    ambient: ["harbor-water", "harbor-gulls"],
    surface: "wood",
  },
  "loc-salt-market": {
    locationId: "loc-salt-market",
    aliases: ["market", "salt-market", "salt_market", "loc_salt_market"],
    exploreMusic: "music-explore-market",
    ambient: ["market-crowd"],
    surface: "cobble",
  },
  "loc-lantern-lark": {
    locationId: "loc-lantern-lark",
    aliases: ["tavern", "lantern-lark", "lantern_lark", "loc_lantern_lark"],
    exploreMusic: "music-explore-tavern",
    ambient: ["tavern-chatter", "tavern-fire"],
    surface: "wood",
  },
  "loc-salt-archive": {
    locationId: "loc-salt-archive",
    aliases: ["archive", "salt-archive", "salt_archive", "loc_salt_archive"],
    exploreMusic: "music-explore-archive",
    ambient: ["archive-hush"],
    surface: "cobble",
  },
  "loc-maren-manor": {
    locationId: "loc-maren-manor",
    aliases: ["manor", "maren-manor", "maren_manor", "loc_maren_manor"],
    exploreMusic: "music-explore-manor",
    ambient: ["manor-rain"],
    surface: "wood",
  },
  "loc-tide-observatory": {
    locationId: "loc-tide-observatory",
    aliases: ["observatory", "tide-observatory", "tide_observatory", "loc_tide_observatory"],
    exploreMusic: "music-explore-observatory",
    ambient: ["observatory-wind"],
    surface: "cobble",
  },
  "loc-lantern-bridge": {
    locationId: "loc-lantern-bridge",
    aliases: ["bridge", "lantern-bridge", "rivervale", "loc_lantern_bridge"],
    exploreMusic: "music-explore-harbor",
    ambient: ["bridge-water", "harbor-gulls"],
    surface: "wood",
  },
  "loc-rivervale-quays": {
    locationId: "loc-rivervale-quays",
    aliases: ["quays", "rivervale-quays", "loc_rivervale_quays"],
    exploreMusic: "music-explore-harbor",
    ambient: ["harbor-water", "harbor-gulls"],
    surface: "wood",
  },
}

const LOCATION_ALIAS = new Map<string, string>()
for (const def of Object.values(LOCATION_AUDIO)) {
  LOCATION_ALIAS.set(def.locationId, def.locationId)
  for (const alias of def.aliases) LOCATION_ALIAS.set(alias, def.locationId)
}

export const AUDIO_EVENTS = [
  "ui:page",
  "ui:parchment",
  "ui:click",
  "ui:choice",
  "ui:dice",
  "ui:gold",
  "ui:quest",
  "combat:hit",
  "combat:bow",
  "combat:spell",
  "combat:block",
  "combat:hurt",
  "combat:death",
  "combat:victory",
  "footstep:wood",
  "footstep:cobble",
  "footstep:dirt",
  "footstep",
  "world:location",
  "world:mood",
  "world:unlock",
] as const

export type AudioEventName = (typeof AUDIO_EVENTS)[number]

const EVENT_CLIPS: Record<string, readonly string[]> = {
  "ui:page": ["ui-page"],
  "ui:parchment": ["ui-parchment"],
  "ui:click": ["ui-click"],
  "ui:choice": ["ui-choice"],
  "ui:dice": ["ui-dice"],
  "ui:gold": ["ui-gold"],
  "ui:quest": ["ui-quest"],
  "combat:hit": ["combat-sword-hit", "combat-sword-hit-2"],
  "combat:bow": ["combat-bow-whoosh", "combat-bow"],
  "combat:spell": ["combat-spell", "combat-spell-2"],
  "combat:block": ["combat-block"],
  "combat:hurt": ["combat-hurt"],
  "combat:death": ["combat-death"],
  "combat:victory": ["combat-victory-sting"],
  "footstep:wood": ["footstep-wood-1", "footstep-wood-2", "footstep-wood-3"],
  "footstep:cobble": ["footstep-cobble-1", "footstep-cobble-2", "footstep-cobble-3"],
  "footstep:dirt": ["footstep-dirt-1", "footstep-dirt-2", "footstep-dirt-3"],
}

export function clipById(id: string): AudioClip | undefined {
  return CLIP_BY_ID.get(id)
}

export function clipUrl(clip: AudioClip, ext: "ogg" | "m4a"): string {
  return `/audio/${clip.path}.${ext}`
}

export function clipsForEvent(event: string): AudioClip[] {
  const ids = EVENT_CLIPS[event] ?? []
  return ids.map((id) => CLIP_BY_ID.get(id)).filter((entry): entry is AudioClip => Boolean(entry))
}

export function resolveLocationId(raw: string | null | undefined): string {
  if (!raw) return "loc-harbor-docks"
  const key = raw.trim().toLowerCase().replace(/_/g, "-")
  return LOCATION_ALIAS.get(raw.trim()) ?? LOCATION_ALIAS.get(key) ?? LOCATION_ALIAS.get(raw.trim().toLowerCase()) ?? "loc-harbor-docks"
}

export function resolveMood(raw: string | null | undefined): AudioMood {
  const key = (raw ?? "explore").trim().toLowerCase()
  return (MOODS as readonly string[]).includes(key) ? (key as AudioMood) : "explore"
}

export function resolveSurface(raw: string | null | undefined, fallback: FootstepSurface = "cobble"): FootstepSurface {
  const key = (raw ?? "").trim().toLowerCase()
  if (key === "wood" || key === "plank" || key === "planks" || key === "bridge" || key === "quay") return "wood"
  if (key === "dirt" || key === "mud" || key === "gravel" || key === "soil") return "dirt"
  if (key === "cobble" || key === "stone" || key === "tile" || key === "concrete") return "cobble"
  return fallback
}

export function musicClipFor(locationId: string, mood: AudioMood): string {
  if (mood === "tense") return "music-tense"
  if (mood === "combat") return "music-combat"
  if (mood === "romance") return "music-romance"
  if (mood === "victory") return "music-victory"
  return LOCATION_AUDIO[resolveLocationId(locationId)]?.exploreMusic ?? "music-explore-harbor"
}

export function locationAudio(locationId: string): LocationAudioDef {
  return LOCATION_AUDIO[resolveLocationId(locationId)] ?? LOCATION_AUDIO["loc-harbor-docks"]!
}
