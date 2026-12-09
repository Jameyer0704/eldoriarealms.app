/** Second-pass prompt when OpenRouter refuses or returns no image (safer, softer wording). */
export function softenArtPrompt(prompt: string): string {
  let p = prompt
  p = p.replace(/\b(seductive|rogue in leather and lace|smirk|threatening|blood|corpse|skull|necro|lich|traitor|death)\b/gi, "heroic")
  p = p.replace(/\b(knight|devoted|shadow|bandit)\b/gi, (m) => m)
  if (!p.includes("wholesome")) {
    p = `${p}, wholesome cozy fantasy romance, gentle mood, safe for book cover`
  }
  if (p.includes("mist") || p.includes("night")) {
    p = p.replace(/mist/gi, "soft fog")
    p = p.replace(/night bokeh/gi, "twilight bokeh")
  }
  return p.slice(0, 3800)
}

export function isRetryableArtFailure(error?: string, status?: number): boolean {
  const e = (error ?? "").toLowerCase()
  if (e.includes("not_configured")) return false
  if (!error && status == null) return true
  if (status === 408 || status === 429 || status === 502 || status === 503 || status === 504) return true
  if (e.includes("timeout") || e.includes("refus") || e.includes("policy") || e.includes("safety")) return true
  if (e.includes("no image") || e === "empty_image") return true
  return false
}