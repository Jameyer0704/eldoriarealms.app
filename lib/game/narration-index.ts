/** Returns each event's narration count through that event in one linear pass. */
export function narrationTurnNumbers(events: readonly { event_type: string }[]): number[] {
  let count = 0
  return events.map((event) => {
    if (event.event_type === "narration") count += 1
    return count
  })
}
