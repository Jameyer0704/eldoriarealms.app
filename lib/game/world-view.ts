import { placeLabel, savedPlace } from "@/lib/game/place-label"
import {
  exactLocation,
  resolveLocationId,
  type LocationId,
  locationById,
  SAVED_HARBOR_DOCKS_NAME,
} from "@/lib/game/locations"
import type { Enemy, GameEvent } from "@/lib/types"
import type { StoryMemory } from "./story-memory"
import { playableNarration } from "./dm-choices"
import { STARTER_SCENARIOS } from "./starter-scenarios"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { PLACES } from "@/lib/content/places"

export const stops = {
  tavern: "The Lantern & Lark",
  garden: "Moon Garden",
  quay: SAVED_HARBOR_DOCKS_NAME,
  tower: "Tide Observatory",
  court: "The Sunken Court",
  ruins: "Salt Archive",
  wilds: "Silkwood",
} as const
// Silkwood has a guide and a route, but is not a separate campaign start.
export const travelDestinations = [
  ...STARTER_SCENARIOS,
  { id: "silkwood", location: stops.wilds, companionId: "marrow_silkwood",
    tagline: "The paths shift at dusk. The guide asks for a story instead of coin." },
] as const
const realmCast = travelDestinations.map(realm => npcDefinitionById(realm.companionId)?.name ?? "")
export type Place = keyof typeof stops

const STOP_TO_LOCATION: Partial<Record<Place, LocationId>> = {
  quay: "loc_harbor_docks",
  tavern: "loc_lantern_lark",
  garden: "loc_moon_garden",
  tower: "loc_tide_observatory",
  ruins: "loc_salt_archive",
}

export function locationIdForPlace(place: Place): LocationId | undefined {
  return STOP_TO_LOCATION[place]
}

export function locationIdForSavedName(name: string): LocationId | undefined {
  return resolveLocationId(savedPlace(name)) ?? resolveLocationId(name)
}

export function displayNameForLocationId(id: LocationId): string {
  return locationById(id).name
}

export function backdropFor(where: string): Place {
  if (/\bbriarwood\b/i.test(where)) return "tavern"
  if (/\bironspire\b/i.test(where)) return "ruins"
  if (/\bstarfall\b/i.test(where)) return "tower"
  if (/\b(bar|pub|tavern|inn|taproom|cider cellar|flagon|lantern (?:&|and) lark|alehouse)\b/i.test(where)) return "tavern"
  if (/\b(garden|grove|moonwell|orchard|bower|meadow)\b/i.test(where)) return "garden"
  if (/\b(harbou?r|quay|docks?|pier|river|ferry|bridge|port|shore|beach|market|rivervale)\b/i.test(where)) return "quay"
  if (/\b(tower|observatory|spire|lighthouse)\b/i.test(where)) return "tower"
  if (/\b(court|castle|throne|palace|hall|gallery|ballroom|manor|chambers?)\b/i.test(where)) return "court"
  if (/\b(archive|dungeon|cellar|ruins?|crypt|cave|vault|temple|tomb|catacombs?)\b/i.test(where)) return "ruins"
  return "wilds"
}

// The map's editable sentence must resolve just like direct free-text travel.
function travelCommand(text: string) {
  return text.trim().replace(/^(?:I|we) set out for /i, "travel to ")
}

// Interpret a direct instruction, never an incidental mention, negation or question.
function requestedDestination(text: string) {
  const command = travelCommand(text).toLowerCase().replace(/[.!]+$/, "").trim()
  const verb = /^(?:(?:please |i |we |let['’]s |i want to |i would like to |i['’]d like to |take me |can we |i['’]ll )?)(?:go|head|walk|make my way|run|travel|return|ride|sail|move|step|enter|visit|take me)(?: back)?(?: to| into| towards?| over to| inside| through)? (?:the |a |an |nearest )?/
  const destination = command.replace(verb, "")
  if (destination === command && !/^(bar|pub|tavern|inn|garden|quay|harbou?r docks?|docks?|tower|observatory)$/.test(command)) return
  return destination
}

function stopForDestination(destination: string): Place | undefined {
  if (/^(?:local |nearest |harbou?r )?(?:tavern|pub|bar|taproom|inn|alehouse|lantern (?:&|and) lark)$/.test(destination)) return "tavern"
  if (/^(?:moon )?garden$/.test(destination)) return "garden"
  if (/^(?:harbou?r docks?|(?:lantern )?quay|harbou?r|docks?|pier)$/.test(destination)) return "quay"
  if (/^(?:tide )?(?:tower|observatory)$/.test(destination)) return "tower"
  if (/^(?:sunken )?court$/.test(destination)) return "court"
  if (/^(?:salt )?archive$/.test(destination)) return "ruins"
  if (/^(?:silkwood|forest|woods)$/.test(destination)) return "wilds"
}

export function requestedStop(text: string): Place | undefined {
  const destination = requestedDestination(text)
  return destination ? stopForDestination(destination) : undefined
}

// A Harbor destination doesn't have to be one of the seven backdrop styles.
function requestedTravelLocation(action: string) {
  const target = requestedDestination(action)
  if (!target) return
  const stop = stopForDestination(target)
  if (stop) return stops[stop]
  const location = exactLocation(target)
  // Recognizing a saved hidden room never authorizes a new trip through its gate.
  if (location && !location.hidden) return location.stop ?? location.name
}

function travelTarget(action: string) {
  return travelCommand(action).replace(/[.!]+$/, "").match(
    /^(?:(?:i|we|please|let’s|let's|i want to) )?(?:travel|go|head|sail|ride|return|visit|walk|take me)(?: back)?(?: to| toward| towards| into| through)? (?:the )?(.+)$/i,
  )?.[1]?.toLowerCase()
}

export function realmJourney(action: string) {
  const destination = travelTarget(action)
  if (!destination) return
  return STARTER_SCENARIOS.find(realm =>
    [realm.title, realm.location, ...realm.location.split(" — "), realm.id.split("-")[0]]
      .some(name => name.toLowerCase().replace(/^the /, "") === destination))
}

export function travelGuidance(action: string) {
  const destination = travelTarget(action)
  const landmark = destination && PLACES.find(place =>
    place.name.toLowerCase().replace(/^the /, "") === destination)
  if (landmark) {
    return `\nThis is travel within the same adventure. Keep the hero, companions, relationships, inventory and unresolved choices. If reachable, describe arrival at ${landmark.name} and emit [LOCATION: ${landmark.name}]. ${landmark.mood} If blocked or waiting on a roll, stay put and omit the location tag.`
  }
  const realm = realmJourney(action)
  if (realm) {
    const npc = npcDefinitionById(realm.companionId)
    return `\nJourney within the same world. Keep the hero, history, companions and inventory. If reachable, narrate the transition and emit [LOCATION: ${realm.location}]. If blocked, stay put. Local contact: ${npc?.name ?? "a local"}. First-visit inspiration only: ${realm.openingHook} Never restart a resolved thread.`
  }
  const location = requestedTravelLocation(action)
  if (location === stops.wilds) {
    return "\nJourney within the same world. Keep this hero, history and pack. If reachable, describe the forest and emit [LOCATION: Silkwood]. Local guide Marrow Wick accepts stories for passage. If blocked or awaiting a roll, keep the current location."
  }
  return location ? "\nThis is a travel request. If reachable, describe the arrival at " + placeLabel(location) +
    " and emit [LOCATION: " + location + "]. If blocked or awaiting a roll, keep the current location and describe the obstacle." : ""
}

/**
 * Recover a map arrival only when the narrator explicitly says the hero
 * reached the requested, authored place. Mentions and planned trips are not
 * movement. Keep structured tags authoritative and do not skip a roll.
 */
/** True when narration keeps the hero outside after a requested trip. */
export function narrationRefusesTravel(narration: string): boolean {
  return /\b(?:turned you back|turns you back|turned back|cannot enter|can't enter|cannot go(?: through)?|can't go(?: through)?|way is blocked|door is locked|bars the way)\b/i.test(
    narration,
  )
}

export function resolveMapArrival(
  action: string,
  narration: string,
  taggedLocation: string | undefined,
  awaitingRoll: boolean,
): string | undefined {
  if (taggedLocation) return savedPlace(taggedLocation)
  if (awaitingRoll) return
  const target = travelTarget(action)
  if (!target) return
  const landmark = PLACES.find(place => place.name.toLowerCase().replace(/^the /, "") === target)
  const realm = realmJourney(action)
  const arrived = landmark?.name ?? realm?.location ?? requestedTravelLocation(action)
  if (!arrived) return

  const normal = (value: string) => value.toLowerCase().replace(/[*_]/g, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim()
  const aliases = [arrived, placeLabel(arrived), ...arrived.split(" — ")]
    .map(name => normal(name).replace(/^the /, ""))
  for (const sentence of normal(narration).split(/[.!?]+\s+|\n+/)) {
    // Arrival prose says "it is not empty" and "when night falls". Only a
    // leading conditional or a real refusal keeps the hero where they are.
    if (/^(?:if|unless|until|when|once|before)\b/.test(sentence)) continue
    if (/\b(?:would|could|might|never|blocked|cannot|can't|unable|prevented|turned back|do not|don't|not yet)\b/.test(sentence)) continue
    if (/\b(?:in the distance|ahead of you|on the horizon)\b/.test(sentence)) continue
    const match = sentence.match(/\byou\b(?:[\s\S]{0,80}?)\b(?:arrive|have arrived|reach|enter|walk|step|go|head|slip|wade|cross|come)\b(?:\s+(?:at|in|into|inside|through|to))?\s+(?:the\s+)?(.+)$/)
    const described = match?.[1]
    if (described && aliases.some(name =>
      described.startsWith(name) && !/[\p{L}\p{N}'-]/u.test(described[name.length] ?? "") &&
      !/^\s+(?:road|trail|path|bridge|gate|roadside|roadway|turnoff)\s+(?:to|towards?|toward)\b/.test(described.slice(name.length))
    )) return savedPlace(arrived)
  }
}

export function enemiesIn(text: string): Enemy[] {
  const result: Enemy[] = []
  const pattern = /(?:\*\*)?([\p{Lu}\d][\p{L}’'\d-]*(?: +(?:of |the )?[\p{Lu}\d][\p{L}’'\d-]*){0,5})(?:\*\*)?\s*\(AC\s*:?\s*(\d{1,3})[ ,;]+HP\s*:?\s*(\d{1,6})\s*\/\s*(\d{1,6})\)/gu
  for (const [, name, armor, hp, max] of text.matchAll(pattern)) {
    if (+max > 0 && +hp <= +max)
      result.push({ name: name.trim(), current_hp: +hp, max_hp: +max, armor_class: +armor })
    if (result.length === 12) break
  }
  return result
}
export type BattleBeat = "ready" | "attack" | "hit" | "miss" | "hurt" | "victory" | "defeat" | "heal"

export function worldView(events: readonly GameEvent[], location: string, memory: StoryMemory | null, playerId: string) {
  let start = events.length
  for (let i = events.length - 1, remaining = 6; i >= 0 && remaining; i--) {
    const row = events[i]
    if (row.event_type === "system" && row.message.startsWith("Tideglass quest resumed · ")) break
    start = i
    if (row.event_type === "narration" || row.event_type === "combat") remaining--
  }
  const turns = events.slice(start).filter(e => e.event_type === "narration" || e.event_type === "combat")
  let foes: Enemy[] = []
  let previous: Enemy | undefined
  let event: BattleBeat = "ready"
  let text = ""
  for (const row of turns) {
    text = playableNarration(row.message).narration
    const listed = enemiesIn(text)
    previous = foes.find(foe => foe.current_hp > 0)
    event = "ready"
    if (listed.length) foes = listed
    const target = listed.find(foe => foe.name === previous?.name) ?? listed[0]
    if (foes.length && /\byou (?:fall unconscious|are defeated|drop to 0 HP)\b/i.test(text)) event = "defeat"
    else if (foes.length && foes.every(foe => !foe.current_hp)) event = "victory"
    else if (/\b(?:you flee|you escape|combat ends|the battle is over|you leave the fight)\b/i.test(text)) foes = []
    else if (target && previous?.name === target.name && previous.current_hp > target.current_hp) event = "hit"
    else if (/\b(?:you take \d+|hits you|strikes you)\b/i.test(text)) event = "hurt"
    else if (/\b(?:you miss|your \w+ misses)\b/i.test(text)) event = "miss"
    else if (/\b(?:you attack|you strike|you cast)\b/i.test(text)) event = "attack"
    else if (/\byou (?:heal|regain \d+)\b/i.test(text)) event = "heal"
    if ((event === "victory" || event === "defeat") && row !== turns.at(-1)) foes = []
  }
  const last = turns.at(-1)
  const line = text.toLowerCase()
  const cast = [...(memory?.npcs ?? []).map(n => n.name), ...realmCast, "Ysra Venn", "Orren Vale", "Seraphine DuMont", "Mara", "Tavia", "Edda", "Miri", "Neris", "Kael", "Theron", "Lyra", "Daren", "Isyra"]
  const companion = cast.find(name => {
    const first = name.split(" ")[0].toLowerCase()
    return first.length > 2 && line.split(/[^\p{L}’'-]+/u).includes(first)
  })
  const together = !!companion && /\b(dance|dances|waltz|tender|holds? your hand|takes? your hand|kiss|heartbeats?|romance|courting)\b/i.test(text)
  const enemy = foes.find(foe => foe.current_hp > 0) ?? foes.at(0)
  const loot = events.slice(-3).reverse().find(row => row.event_type === "loot" && (!row.player_id || row.player_id === playerId))
  return {
    location, place: backdropFor(location), companion, together, enemy, foes, event,
    beat: last?.id ?? "opening", loot: loot?.message,
    boss: !!enemy && /\b(boss|champion|colossus|ancient|horror|warlord|lich|dragon|titan|queen|king)\b/i.test(foes.length > 1 ? enemy.name : enemy.name + " " + text),
  }
}
