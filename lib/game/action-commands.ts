/** A local command either ran, declined to handle prose, or has feedback for the player. */
export type CommandResult = boolean | string
export type CommandHandler = { run: (text: string) => CommandResult }

/** Match the entire line. Never extract a move from a longer roleplay message. */
export function commandText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^\/\s*/, "")
    .replace(/[’‘]/g, "'")
    .replace(/[_-]+/g, " ")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .replace(/^i /, "")
    .replace(/[.!]+$/, "")
    .trim()
}

export function choiceIndex(text: string, labels: readonly string[]): number {
  const command = commandText(text)
  if (!command) return -1
  const number = /^(?:(?:choose|choice|option) )?#?(\d+)$/.exec(command)
  if (number) {
    const index = Number(number[1]) - 1
    return index >= 0 && index < labels.length ? index : -1
  }
  const index = labels.findIndex((label) => commandText(label) === command)
  return index >= 0 && !labels.slice(index + 1).some((label) => commandText(label) === command)
    ? index
    : -1
}

export const bossStances = [
  { id: "risk", label: "Strike" },
  { id: "wit", label: "Exploit" },
  { id: "heart", label: "Duet" },
] as const

export function stanceForCommand(text: string) {
  const command = commandText(text)
  return bossStances.find(({ id, label }) =>
    [id, label.toLowerCase(), id + " stance", "take a " + id + " stance"].includes(command),
  )?.id
}
