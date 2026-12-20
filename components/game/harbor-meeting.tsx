"use client"

import { commandText } from "@/lib/game/action-commands"
import { harborDestinations as routes, suggestedMove, type HarborVisit } from "@/lib/game/tide-command"
import { CommandForm, navigateButtons } from "./command-form"
import { placeLabel } from "@/lib/game/place-label"
import { useEffect, useId, useRef } from "react"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import { backdropFor } from "@/lib/game/world-view"
import { quayAccount } from "./quay-interlude"
import { WorldScene } from "./world-scene"
import styles from "./harbor-meeting.module.css"

const prompts = [
  "The stairs and the ferry both reach the tower. Who carries the register?",
  "The garden gate opens when the lens turns. Risk a roll or trade your relic for the twelve names.",
  "The path leads back to Harbor Docks. Who will stand with you when the ferry returns?",
]

function encounter(save: TideSave, actor: HarborVisit) {
  const step = save.moves.length
  if (actor === "travel") return { name: routes[step], line: prompts[step] }
  if (actor === "mara") return {
    name: "Mara",
    role: "Bell keeper",
    line: step === 3 ? quayAccount(save, "register") :
      save.moves[3] === "restore" ? "“Listen. Twelve voices singing on the ferry. So who is ringing the bell beneath us?”" :
      save.moves[3] === "publish" ? "“The minister ran at dawn. His boat’s still here, and something is ringing under it.”" :
      "“We buried the proof under this pier. Now the bell rings each time the tide touches it.”",
  }
  if (actor === "ysra") return {
    name: "Ysra Venn",
    role: "Ferry captain",
    line: step === 0
      ? "“My sister’s the one in the yellow shawl. Let me take them across before the ink dries. I’ll give you my Wakeglass.”"
      : "“I saved you the first pear of the year. We could split it, or you could tell me why you keep looking at the ballroom.”",
    only: step === 0 ? "ferry" : undefined,
  }
  return {
    name: "Orren Vale",
    role: "Astronomer",
    line: step === 0
      ? "“That page bears the minister’s seal. Give me one bell to copy it. I’ll get you into the observatory myself.”"
      : step === 1
        ? save.moves[0] === "ferry"
          ? "“Hold the blue glass to the second moon. Get the angle wrong and we lose the names. Break it, and I can save them all.”"
          : "“My seal fits the brass ring. Use it as a guide, or leave it in the mechanism and I can guarantee all twelve names.”"
        : "“I know the steps of every planet by heart. I’m less sure of the ones they dance here. Will you teach me?”",
    only: step === 0 ? "writ" : undefined,
  }
}

export function HarborMeeting({ actor, save, hero = "You", look, ancestry, onDismiss, onChoose }: {
  actor: HarborVisit
  save: TideSave
  hero?: string
  look?: string
  ancestry?: string
  onDismiss: () => void
  onChoose: (id: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const description = useId()
  const view = tideView(save)
  const meeting = encounter(save, actor)
  const only = "only" in meeting ? meeting.only : undefined
  const options = view.choices.filter(option => !only || option.id === only)
  function dismiss() {
    ref.current?.close()
    onDismiss()
  }
  function choose(id: string) {
    dismiss()
    onChoose(id)
  }
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector("h2")?.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={styles.meeting} aria-labelledby={title} aria-describedby={description}
      onKeyDown={event => navigateButtons(event, ":scope > button")}
      onCancel={event => { event.preventDefault(); dismiss() }}>
      {actor !== "travel" && (
        <div className={styles.scene}>
          <WorldScene place={backdropFor(view.place)} location={view.place}
            hero={hero} look={look} ancestry={ancestry}
            companion={meeting.name} beat={actor + view.step} />
        </div>
      )}
      <header>
        <small>{actor === "travel" && placeLabel(view.place) + " · "}{view.watch}</small>
        <h2 tabIndex={-1} id={title}>{meeting.name}{"role" in meeting && " · " + meeting.role}</h2>
      </header>
      <p id={description}>{meeting.line}</p>
      <small>{routes[view.step] ? "Travel to " + routes[view.step] : "Choose your next move"}</small>
      {options.map((option, index) =>
        <button type="button" key={option.id} onClick={() => choose(option.id)}>
          <strong><span aria-hidden>{index + 1}. </span>{option.label}</strong>
          {option.id === "align" && <b>{view.roll?.odds}</b>}
          <span>{option.stake}</span>
        </button>
      )}
      <CommandForm label="Dialogue command" hint="Type a reply number, its label, or Back." run={text => {
        if (["back", "back to the harbor", "close"].includes(commandText(text))) {
          dismiss()
          return true
        }
        const option = suggestedMove(text, save, only)
        if (!option) return false
        choose(option.id)
        return true
      }} />
      <button type="button" onClick={dismiss}>Back to the harbor</button>
    </dialog>
  )
}
