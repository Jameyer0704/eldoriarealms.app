const CHOICE_SUFFIX = /\n?__choices__:\s*(\[[\s\S]*\])\s*$/
const CHOICE_BLOCK = /\[CHOICES\][\s\S]*$/i
const INTERNAL_ID = /\b(?:loc|npc|quest|item|session|player|evt|event)_[a-z0-9_-]+\b/gi
const INTERNAL_LABEL =
  /\b(?:explore talk|dungeon master|your action|system event|story_init_lock|__char_meta)\b/gi

export function stripChoiceProtocol(raw: string): { narration: string; choices: string[] } {
  const match = raw.match(CHOICE_SUFFIX)
  if (!match || match.index === undefined) {
    return { narration: sanitizeStoryText(raw), choices: [] }
  }
  let choices: string[] = []
  try {
    const parsed = JSON.parse(match[1] ?? "[]") as unknown
    if (Array.isArray(parsed)) {
      choices = parsed.filter((choice): choice is string => typeof choice === "string")
    }
  } catch {
    choices = []
  }
  return {
    narration: sanitizeStoryText(raw.slice(0, match.index)),
    choices,
  }
}

export function sanitizeStoryText(raw: string): string {
  let text = raw.replace(CHOICE_SUFFIX, "").replace(CHOICE_BLOCK, "")
  text = text.replace(/__choices__[\s\S]*$/i, "")
  text = text.replace(INTERNAL_ID, "")
  text = text.replace(INTERNAL_LABEL, "")
  text = text.replace(/\*\*([^*]+)\*\*/g, "$1")
  text = text.replace(/[ \t]{2,}/g, " ")
  text = text.replace(/ ?([,.;:!?])/g, "$1")
  text = text.replace(/\n{3,}/g, "\n\n")
  return text.trim()
}

export function containsInternalStoryLeak(text: string): boolean {
  return (
    /__choices__/i.test(text) ||
    /\[CHOICES\]/i.test(text) ||
    /\b(?:loc|npc|quest|item|session|player|evt|event)_[a-z0-9_-]+\b/i.test(text) ||
    /\b(?:explore talk|dungeon master)\b/i.test(text)
  )
}

export function sanitizePlayerAction(raw: string): string {
  const stripped = raw.replace(/^\*\*[^*]{1,80}?(?::\*\*|\*\*:)\s*/, "")
  return sanitizeStoryText(stripped)
}
