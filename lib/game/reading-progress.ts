export function computeReadingProgress(scrollTop: number, scrollHeight: number, clientHeight: number): number {
  if (!Number.isFinite(scrollTop) || !Number.isFinite(scrollHeight) || !Number.isFinite(clientHeight)) return 0
  const max = scrollHeight - clientHeight
  if (max <= 0) return 0
  const ratio = scrollTop / max
  if (!Number.isFinite(ratio)) return 0
  return Math.min(100, Math.max(0, ratio * 100))
}