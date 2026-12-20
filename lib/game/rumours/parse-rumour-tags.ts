const RUMOUR_TAG = /\[RUMOUR:\s*([a-z0-9_]+)\s*\]/gi

export function parseRumourTags(raw: string): string[] {
  const out: string[] = []
  let m: RegExpExecArray | null
  const re = new RegExp(RUMOUR_TAG.source, "gi")
  while ((m = re.exec(raw)) !== null) {
    out.push(m[1])
  }
  return out
}

export function stripRumourTags(raw: string): string {
  return raw
    .replace(new RegExp(RUMOUR_TAG.source, "gi"), "")
    .replace(/\s{2,}/g, " ")
    .trim()
}