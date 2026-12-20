/**
 * A clean EOF is also possible after a proxy drops a partial response.
 * Require the server's explicit completion event before accepting the turn.
 * Report readiness immediately, then drain through any late error.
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
  let held = ""
  let confirmed = false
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
    if (msg.type === "reset") {
      if (visible.trim()) held = visible
      visible = ""
      onText("")
    } else if (msg.type === "delta" && msg.text) {
      visible += msg.text
      if (visible.trim()) held = ""
      onText(visible)
    } else if (msg.type === "roll" && msg.roll) {
      onRoll?.(msg.roll)
    } else if (msg.type === "done" && !confirmed) {
      confirmed = true
      onReady?.()
    } else if (msg.type === "error") {
      if (!confirmed) failed = msg.code || "DM_UNAVAILABLE"
    }
  }

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, "\n")
    let split = buffer.indexOf("\n\n")
    while (split >= 0) {
      take(buffer.slice(0, split))
      buffer = buffer.slice(split + 2)
      split = buffer.indexOf("\n\n")
    }
  }
  buffer += decoder.decode()
  if (buffer.trim()) take(buffer)
  if (failed) {
    // A finished reply must survive a trailing reset and DM_UNAVAILABLE.
    // The quality retry clears the preview, then the failed retry must not
    // erase the outcome the player already received.
    const kept = visible.trim() ? visible : held
    if (kept.trim()) {
      if (!visible.trim()) onText(kept)
      return
    }
    throw new Error(failed)
  }
  if (!confirmed) throw new Error("TURN_UNCONFIRMED")
}
