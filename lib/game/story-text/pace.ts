export const STORY_STEP_MS = 240 + 30
const STEP_MS = STORY_STEP_MS
const MAX_ANIMATED = 6

/** The remaining blocks enter together with the sixth block. */
export function storyBlockDelayMs(index: number): number {
  return Math.min(index, MAX_ANIMATED - 1) * STEP_MS
}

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
    if (elapsedMs >= storyBlockDelayMs(i)) visible = i + 1
  }
  if (blockCount > MAX_ANIMATED && elapsedMs >= storyBlockDelayMs(MAX_ANIMATED)) {
    visible = blockCount
  }
  return visible
}