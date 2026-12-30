export interface PlayerActionParts {
  speaker: string | null
  body: string
}

const PLAYER_PREFIX = /^\*\*([^*]{1,80}?)(?::\*\*|\*\*:)\s*([\s\S]*)$/

export function splitPlayerActionMessage(message: string): PlayerActionParts {
  const match = message.trim().match(PLAYER_PREFIX)
  if (!match) {
    return { speaker: null, body: message.replace(/\*\*/g, "").trim() }
  }
  return {
    speaker: match[1]!.replace(/\*\*/g, "").trim(),
    body: (match[2] ?? "").replace(/\*\*/g, "").trim(),
  }
}
