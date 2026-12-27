import { RULES_GLOSSARY } from "./entries"
import type { GlossaryCategory, GlossaryEntry } from "./types"

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ")
}

function haystack(entry: GlossaryEntry): string {
  return normalize([entry.term, entry.id, entry.short, entry.body, ...entry.aliases].join(" "))
}

/** Case-insensitive search over term, aliases, and body. Empty query returns the full list. */
export function searchGlossary(
  query: string,
  options?: { category?: GlossaryCategory | "all"; entries?: GlossaryEntry[] },
): GlossaryEntry[] {
  const entries = options?.entries ?? RULES_GLOSSARY
  const category = options?.category ?? "all"
  const scoped = category === "all" ? entries : entries.filter((entry) => entry.category === category)
  const needle = normalize(query)
  if (!needle) return scoped
  const tokens = needle.split(/\s+/).filter(Boolean)
  return scoped.filter((entry) => {
    const text = haystack(entry)
    return tokens.every((token) => text.includes(token))
  })
}
