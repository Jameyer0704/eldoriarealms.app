import type { ParsedBondTag } from "./types"

const BOND_TAG = /\[\s*BOND\s*:\s*([a-z0-9_]+)\s*\|\s*([a-z0-9_]+)\s*\]/gi

export function parseBondTags(raw: string): ParsedBondTag[] {
  const text = typeof raw === "string" ? raw : ""
  const out: ParsedBondTag[] = []
  let match: RegExpExecArray | null
  BOND_TAG.lastIndex = 0
  while ((match = BOND_TAG.exec(text)) !== null) {
    out.push({ npcId: match[1].trim().toLowerCase(), kind: match[2].trim().toLowerCase() })
  }
  return out
}

export function stripBondTags(raw: string): string {
  const text = typeof raw === "string" ? raw : ""
  return text
    .replace(BOND_TAG, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}