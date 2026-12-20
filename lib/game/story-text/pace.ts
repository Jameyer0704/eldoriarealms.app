export const STORY_STEP_MS = 270
const MAX_ANIMATED = 6

export function visiblePaceCount(input: {
  blockCount: number
  streaming: boolean
  reducedMotion: boolean
  elapsedMs: number
}): number {
  const { blockCount, streaming, reducedMotion, elapsedMs } = input
  if (blockCount <= 0) return 0
  if (reducedMotion || streaming) return blockCount

  let visible = 0
  const animatedSteps = Math.min(MAX_ANIMATED, blockCount)
  for (let i = 0; i < animatedSteps; i++) {
    if (elapsedMs >= i * STORY_STEP_MS) visible = i + 1
  }
  if (blockCount > MAX_ANIMATED && elapsedMs >= (MAX_ANIMATED - 1) * STORY_STEP_MS) {
    visible = blockCount
  }
  return visible
}
