"use client"

import { useState } from "react"
import { GameShell, GameShellHeader, useGameShell } from "./game-shell"
import preview from "./game-shell-preview.module.css"

const HERO = "/assets/cartoon/portraits/portrait-miri-neutral.webp"
const NPC = "/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp"
const PLATE = "/images/eldoria/locations/location-harbor-docks-dusk.webp"

function PreviewStory() {
  const { openDialogue } = useGameShell()
  return (
    <div className={preview.storyInner}>
      <p className={preview.kicker}>Harbor Docks · dusk</p>
      <p className={preview.prose}>
        Lanterns stitch gold across the wet planks. Nerissa waits at the gangplank, salt wind
        tugging a dark curl loose, as if the tide itself has brought you a question.
      </p>
      <p className={preview.prose}>
        The painted harbor holds still. The story stays in this feed, clear of chrome, while the
        composer remains pinned below.
      </p>
      <div className={preview.choiceRow}>
        <button type="button" className={preview.choice} onClick={openDialogue}>
          Ask Nerissa why she waited
        </button>
        <button type="button" className={preview.choice}>
          Study the tide charts by lantern light
        </button>
        <button type="button" className={preview.choice}>
          Walk the quay toward the Salt Market
        </button>
      </div>
    </div>
  )
}

function PreviewComposer() {
  const [value, setValue] = useState("")
  return (
    <form
      className={preview.composerForm}
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      <input
        className={preview.composerInput}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="What do you do?"
        aria-label="What do you do?"
        autoComplete="off"
      />
      <button type="submit" className={preview.send}>
        Send
      </button>
    </form>
  )
}

export function GameShellPreview({
  initialDialogueOpen = false,
}: {
  initialDialogueOpen?: boolean
}) {
  return (
    <GameShell
      defaultDialogueOpen={initialDialogueOpen}
      headerModel={{
        heroName: "Miri",
        heroSrc: HERO,
        place: "Harbor Docks",
        hp: "18/22 HP",
        gold: "47 gold",
      }}
      header={
        <GameShellHeader
          heroName="Miri"
          heroSrc={HERO}
          place="Harbor Docks"
          hp="18/22 HP"
          gold="47 gold"
        />
      }
      stage={
        <div
          className={preview.stageFill}
          style={{ backgroundImage: `url(${PLATE})` }}
          role="img"
          aria-label="Harbor Docks at dusk"
        >
          <p className={preview.stageCaption}>Painted scene stage · placeholder</p>
        </div>
      }
      story={<PreviewStory />}
      composer={<PreviewComposer />}
      help={
        <p className={preview.helpCopy}>
          Help sits below the header. Hit points and gold stay visible, and this panel never covers
          the top bar.
        </p>
      }
      dialogue={
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={preview.dialoguePortrait} src={NPC} alt="Nerissa Solis" />
          <p className={preview.dialogueCopy}>
            “You came back with the tide,” Nerissa says, voice low enough for the lanterns. “Tell me
            you still mean to hear the rest.”
          </p>
        </div>
      }
      drawers={{
        map: <p className={preview.drawerCopy}>Map drawer placeholder. Travel stays in this overlay.</p>,
        inventory: (
          <p className={preview.drawerCopy}>Inventory drawer placeholder. The satchel lives here.</p>
        ),
        character: (
          <p className={preview.drawerCopy}>Character drawer placeholder. Bonds and vitality live here.</p>
        ),
        journal: (
          <p className={preview.drawerCopy}>Journal drawer placeholder. Quests and rumors live here.</p>
        ),
        settings: (
          <p className={preview.drawerCopy}>
            Settings drawer placeholder. Mature Mode stays untouched by this shell.
          </p>
        ),
      }}
    />
  )
}
