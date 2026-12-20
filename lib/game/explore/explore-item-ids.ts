/** Sage explore content uses kebab ids; catalog uses underscores. */

export function normalizeExploreItemId(contentId: string): string {
  const trimmed = contentId.trim()
  if (!trimmed) return trimmed
  if (trimmed.includes("_")) return trimmed
  if (trimmed.startsWith("i-")) {
    return `i_${trimmed.slice(2).replace(/-/g, "_")}`
  }
  return trimmed.replace(/-/g, "_")
}

export function toExploreContentItemId(catalogId: string): string {
  if (catalogId.includes("-")) return catalogId
  if (catalogId.startsWith("i_")) {
    return `i-${catalogId.slice(2).replace(/_/g, "-")}`
  }
  return catalogId.replace(/_/g, "-")
}