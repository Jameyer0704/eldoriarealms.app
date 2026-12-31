import { flushSync } from "react-dom"

/** Commit the greeting panel before the narrator request is sent. */
export function showGreetingBeforeNarrator(show: () => void): void {
  flushSync(show)
}
