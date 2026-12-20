const QUEST_TAG = /\[QUEST:\s*([a-z0-9_-]+)\s*\|\s*([a-z0-9_-]+)\s*\]/gi

export function parseQuestTags(raw: string): { questId: string; stepId: string }[] {
  const out: { questId: string; stepId: string }[] = []
  let m: RegExpExecArray | null
  const re = new RegExp(QUEST_TAG.source, "gi")
  while ((m = re.exec(raw)) !== null) {
    out.push({ questId: m[1], stepId: m[2] })
  }
  return out
}

export function stripQuestTags(raw: string): string {
  return raw
    .replace(new RegExp(QUEST_TAG.source, "gi"), "")
    .replace(/\s{2,}/g, " ")
    .trim()
}
