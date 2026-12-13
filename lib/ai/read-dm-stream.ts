/**
 * Reads the dungeon-master SSE body. Resolves when the server sends `done`
 * or the body ends after text, and rejects on an `error` event.
 * The caller should unlock the input as soon as this resolves — it does not
 * wait for images, speech, or the story-summary model.
 */
export type DmStreamRollPayload = {
  dice: string
  results: number[]
  modifier?: number
  total: number
  purpose?: string
  success?: boolean
  dc?: number
  advantage?: boolean
  disadvantage?: boolean
  dropped?: number[]
}

export async function readDmStream(
  response: Response,
  onText: (visible: string) => void,
  onReady?: () => void,
  onRoll?: (roll: DmStreamRollPayload) => void,
): Promise<void> {
  if (!response.ok || !response.body) {
    let code = "DM_UNAVAILABLE"
    try {
      const data = (await response.json()) as { error?: string }
      if (data.error) code = data.error
    } catch {
      // Non-JSON error page.
    }
    throw new Error(code)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let visible = ""
  let failed: string | null = null

  const take = (block: string) => {
    const line = block.split("\n").find((entry) => entry.startsWith("data:"))
    if (!line) return
    const msg = JSON.parse(line.slice(5).trim()) as {
      type?: string
      text?: string
      code?: string
      roll?: DmStreamRollPayload
    }
    if (msg.type === "delta" && msg.text) {
      visible += msg.text
      onText(visible)
    } else if (msg.type === "roll" && msg.roll) {
      onRoll?.(msg.roll)
    } else if (msg.type === "done") {
      onReady?.()
    } else if (msg.type === "error") {
      failed = msg.code || "DM_UNAVAILABLE"
    }
  }

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let split = buffer.indexOf("\n\n")
    while (split >= 0) {
      take(buffer.slice(0, split))
      buffer = buffer.slice(split + 2)
      split = buffer.indexOf("\n\n")
    }
  }
  if (buffer.trim()) take(buffer)
  if (failed) throw new Error(failed)
}
