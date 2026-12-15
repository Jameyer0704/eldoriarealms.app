import type { CourtPostscript } from "./court-postscript"

// Inventory describes the confirmed crossing. The journal owns the draft.
export function keepsakeHint(note: CourtPostscript) {
  const scene = note?.crossing
  if (!note || !scene?.route) return
  const { route, spent } = scene
  const postscript = `Open the Tideglass journal, then “Postscript from ${note.name}”.`
  return {
    title: `${route.item} · ${spent ? "Spent" : "In hand"}`,
    location: spent ? route.after : route.landmark,
    effect: spent ? route.ending : route.effect,
    guidance: !spent
      ? `${postscript} Choose “${route.use}”. Send the draft unchanged to spend the ${route.item} when the narrator replies.`
      : note.returnLetter && !note.returnLetter.answered
        ? `${postscript} Read the morning letter and choose “Draft a personal reply”.`
        : undefined,
  }
}
