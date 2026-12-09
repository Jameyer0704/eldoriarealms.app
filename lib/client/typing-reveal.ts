/** Grapheme-safe length for narration reveal (falls back to code units). */
export function graphemeLength(text: string): number {
  if (!text) return 0
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" })
    let n = 0
    for (const _ of seg.segment(text)) n++
    return n
  }
  return text.length
}

/** Slice the first `count` graphemes from `text`. */
export function sliceGraphemes(text: string, count: number): string {
  if (!text || count <= 0) return ""
  if (count >= graphemeLength(text)) return text
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" })
    let n = 0
    let out = ""
    for (const part of seg.segment(text)) {
      if (n >= count) break
      out += part.segment
      n++
    }
    return out
  }
  return text.slice(0, count)
}

/**
 * How many graphemes to reveal this frame.
 * Catches up when the stream buffer is large; prefers word boundaries when pacing normally.
 */
export function graphemesToRevealThisFrame(params: {
  backlogGraphemes: number
  deltaMs: number
  baseGraphemesPerSecond?: number
}): number {
  const { backlogGraphemes, deltaMs, baseGraphemesPerSecond = 42 } = params
  if (backlogGraphemes <= 0 || deltaMs <= 0) return 0

  if (backlogGraphemes > 360) return backlogGraphemes

  const catchUpFactor = Math.min(6, 1 + backlogGraphemes / 72)
  const raw = (baseGraphemesPerSecond * catchUpFactor * deltaMs) / 1000
  const minStep = backlogGraphemes > 48 ? 6 : 1
  return Math.max(minStep, Math.ceil(raw))
}

/** Extend a string index to the next whitespace boundary when close (plain text). */
export function extendToWordBoundary(text: string, fromIndex: number, maxExtra = 14): number {
  if (fromIndex >= text.length) return text.length
  const slice = text.slice(fromIndex, fromIndex + maxExtra)
  const space = slice.search(/\s/)
  if (space > 0) return fromIndex + space + 1
  return fromIndex
}

/** Longest shared prefix length (code units — safe when stream only appends ASCII-heavy narration). */
export function sharedPrefixLength(a: string, b: string): number {
  const len = Math.min(a.length, b.length)
  let i = 0
  while (i < len && a.charCodeAt(i) === b.charCodeAt(i)) i++
  return i
}