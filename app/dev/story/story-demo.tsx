"use client"

import { useMemo, useState } from "react"
import { choicesFromLines } from "@/components/story/choice-paths"
import { StoryPlaySurface } from "@/components/story/story-play-surface"
import type { StoryChoice, StoryFeedEntry, StoryMode } from "@/components/story/types"
import styles from "@/components/story/story.module.css"

const OPENING: StoryFeedEntry[] = [
  {
    kind: "narration",
    id: "open-1",
    text: "Harbor lanterns sway over wet planks. Salt wind tugs at your cloak, and the tide keeps a patient rhythm against the piles.",
  },
  {
    kind: "narration",
    id: "open-2",
    text: '"You kept the letter," Nerissa Solis says, her voice low against the water. "Most people lose softer things first."',
    speaker: {
      name: "Nerissa Solis",
      portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp",
    },
  },
  {
    kind: "player",
    id: "open-3",
    text: "I tell Nerissa I came because the letter asked for a careful listener.",
  },
  {
    kind: "narration",
    id: "open-4",
    text: "She studies you for a breath, then nods toward the darker stretch of pier. A watch lantern turns the fog to gold.",
    speaker: {
      name: "Nerissa Solis",
      portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-neutral.webp",
    },
    roll: {
      natural: 16,
      modifier: 3,
      total: 19,
      dc: 14,
      skill: "Persuasion",
      outcome: "success",
    },
  },
]

const OPENING_CHOICES = choicesFromLines([
  "heart: Tell Nerissa you are glad she waited.",
  "wit: Ask what the letter is meant to hide.",
  "risk: Watch the pier before you step closer.",
])

const FOLLOW_UPS: Record<string, string> = {
  romantic:
    "Nerissa's guarded smile warms by a degree. \"Then stay close. The harbor is kinder when someone keeps pace.\"",
  adventure:
    "She glances at the sealed fold. \"It hides a name, and a road that is not ready. Ask again when the tide is quieter.\"",
  tactical:
    "You mark the watchman's lantern and the loose board by the skiff. Nerissa notices, and does not interrupt.",
}

export function StoryDemo() {
  const [entries, setEntries] = useState<StoryFeedEntry[]>(OPENING)
  const [choices, setChoices] = useState<StoryChoice[]>(OPENING_CHOICES)
  const [turns, setTurns] = useState({ used: 3, limit: 12 })
  const [mode, setMode] = useState<StoryMode>("play")
  const [busy, setBusy] = useState(false)
  const [locked, setLocked] = useState(false)
  const [streamingText, setStreamingText] = useState<string | null>(null)

  const lock = useMemo(
    () =>
      locked
        ? { message: "The road to Rivervale opens after you finish Chapter 1." }
        : null,
    [locked],
  )

  async function commitTurn(text: string, path?: StoryChoice["path"]) {
    if (busy || streamingText) return
    setBusy(true)
    setChoices([])
    setEntries((current) => [
      ...current,
      { kind: "player", id: `player-${current.length + 1}`, text },
    ])
    const reply =
      (path && FOLLOW_UPS[path]) ||
      "The harbor answers in lantern-light. Nerissa waits to hear what you will do next."
    setStreamingText("")
    for (let i = 1; i <= reply.length; i += 3) {
      const slice = reply.slice(0, i)
      setStreamingText(slice)
      await wait(16)
    }
    setStreamingText(null)
    setEntries((current) => [
      ...current,
      {
        kind: "narration",
        id: `narration-${current.length + 1}`,
        text: reply,
        speaker: reply.includes("Nerissa")
          ? {
              name: "Nerissa Solis",
              portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp",
            }
          : null,
      },
    ])
    setTurns((current) => ({ ...current, used: current.used + 1 }))
    setChoices(OPENING_CHOICES)
    setBusy(false)
  }

  return (
    <div className={styles.demoShell}>
      <div className={styles.demoTools} role="toolbar" aria-label="Story preview controls">
        <button type="button" onClick={() => setMode(mode === "play" ? "read" : "play")}>
          {mode === "play" ? "Read mode" : "Play mode"}
        </button>
        <button type="button" onClick={() => setLocked((value) => !value)}>
          {locked ? "Unlock composer" : "Lock Rivervale"}
        </button>
      </div>
      <StoryPlaySurface
        entries={entries}
        choices={choices}
        turns={turns}
        streamingText={streamingText}
        mode={mode}
        busy={busy}
        lock={lock}
        placeLabel="Harbor Docks"
        locationSubtitle="Dusk · Low Tide · Chapter I"
        speakerRole="Harbor Cartographer · Lantern Pier"
        goldLabel="75 GP"
        playerName="Aria · You"
        playerPortraitSrc="/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp"
        party={[
          {
            id: "aria",
            name: "Aria · Rogue",
            portraitSrc: "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
            hp: 24,
            maxHp: 24,
            level: 3,
            leader: true,
          },
          {
            id: "ysra",
            name: "Ysra Venn",
            portraitSrc: "/images/eldoria/portraits/portrait-ysra-venn-neutral.webp",
            hp: 22,
            maxHp: 24,
            level: 3,
          },
        ]}
        onSend={(text) => commitTurn(text)}
        onChoice={(choice) => commitTurn(choice.text, choice.path)}
      />
    </div>
  )
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
