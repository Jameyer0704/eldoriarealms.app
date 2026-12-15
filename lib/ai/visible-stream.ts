/**
 * Hides mechanical tags such as [DAMAGE: 4] from text as it streams, without
 * holding back ordinary prose. An unclosed "[" is released once it cannot be
 * one of the engine tags.
 */

const TAG_NAMES = [
  "XP_GAINED",
  "DAMAGE",
  "HEAL",
  "GOLD_GAINED",
  "GOLD_LOST",
  "ITEM_GAINED",
  "LOCATION",
  "SPELL_CAST",
  "CONDITION_ADD",
  "CONDITION_REMOVE",
  "SHORT_REST",
  "LONG_REST",
  "DEATH_SAVE",
] as const

const COMPLETE_TAG = new RegExp(`^\\[(${TAG_NAMES.join("|")})(:[^\\]]*|])`)

function couldBeTag(fragment: string): boolean {
  if (!fragment.startsWith("[")) return false
  const body = fragment.slice(1)
  if (body.length === 0) return true
  if ("[CHOICES]".startsWith(fragment.toUpperCase())) return true
  return TAG_NAMES.some((name) => name.startsWith(body) || body.startsWith(name))
}

export function createVisibleNarrationFilter() {
  let hold = ""
  let choicesStarted = false

  const drain = (ended: boolean): string => {
    let out = ""
    while (hold.length > 0) {
      const open = hold.indexOf("[")
      if (open === -1) {
        out += hold
        hold = ""
        break
      }
      out += hold.slice(0, open)
      const rest = hold.slice(open)
      const close = rest.indexOf("]")
      if (close === -1) {
        if (ended || !couldBeTag(rest) || rest.length > 120) {
          out += rest
          hold = ""
        } else {
          hold = rest
        }
        break
      }
      const token = rest.slice(0, close + 1)
      hold = rest.slice(close + 1)
      // The final choice block is rendered from the validated, persisted response.
      if (token.toUpperCase() === "[CHOICES]") {
        choicesStarted = true
        hold = ""
        break
      }
      if (!COMPLETE_TAG.test(token)) out += token
    }
    return out
  }

  return {
    push(chunk: string): string {
      if (choicesStarted) return ""
      hold += chunk
      return drain(false)
    },
    flush(): string {
      return drain(true)
    },
  }
}

export function countNarrations(events: { event_type: string }[]): number {
  let n = 0
  for (const event of events) {
    if (event.event_type === "narration") n += 1
  }
  return n
}
