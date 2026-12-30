import { commandText } from "@/lib/game/action-commands"
import type { RegionMapModel, TravelMode } from "./travel-types"
import type { LocationId } from "@/lib/game/locations"

export function mapName(text: string) {
  return commandText(text).replace(/^(?:select |show |map )?(?:the )?/, "")
}

/** All three charts can share one sheet. Keep navigation local to its active command field. */
export function runMapNavigation(text: string, close?: () => void, landmarks?: () => void) {
  const command = commandText(text)
  if (
    close &&
    ["back", "back to story", "close", "close panel", "close map", "close world map"].includes(
      command,
    )
  ) {
    close()
    return true
  }
  if (
    landmarks &&
    ["landmarks", "discovered places", "landmarks and discovered places"].includes(command)
  ) {
    landmarks()
    return true
  }
  return false
}

/** Match a complete destination label or a command on the currently displayed chart. */
export function chartDestination(text: string) {
  const command = commandText(text)
  const travel =
    /^(?:travel|go|walk|return|back|enter|prepare|set out for)(?: to)?(?: (.+))?$/.exec(command)
  return { travel: !!travel, name: mapName(travel ? (travel[1] ?? "") : command) }
}

type MapChoice = { id: LocationId; action: "select" | "enter" | TravelMode }

/** Interpret labels against a particular visible map, never the global catalog. */
export function matchMapCommand(
  text: string,
  model: RegionMapModel,
  selected?: string,
): MapChoice | undefined {
  const command = commandText(text)
  const travel =
    /^(fast travel|go straight there|go straight|travel|walk|go|set out for|enter)(?: to)?(?: (.+))?$/.exec(
      command,
    )
  const action = !travel
    ? "select"
    : travel[1] === "enter"
      ? "enter"
      : /^(fast|go straight)/.test(travel[1]!)
        ? "fast"
        : "walk"
  const name = travel ? travel[2] : command
  const nodes = model.nodes.filter(
    (node) => node.kind === "location" && node.state !== "undiscovered",
  )
  const matches = nodes.filter((node) =>
    name
      ? [node.name, node.label, node.id].some((label) => mapName(name) === mapName(label))
      : node.id === selected,
  )
  if (matches.length !== 1) return undefined
  return { id: matches[0]!.id as LocationId, action }
}
