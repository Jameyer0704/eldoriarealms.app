"use client"

import { placeLabel } from "@/lib/game/place-label"
import { commandText } from "@/lib/game/action-commands"
import { useId, useRef, useState, type Ref, type RefObject } from "react"
import { ArrowRight } from "lucide-react"
import { charm, activeTrial, ward, type OutingAction } from "@/lib/game/harbor-outing"
import { stops } from "@/lib/game/world-view"
import { archiveCommand, harborVisit, outingCommand, suggestedMove, type HarborVisit } from "@/lib/game/tide-command"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import { WorldScene } from "./world-scene"
import { HarborDate } from "./harbor-date"
import { HarborRoutes } from "./harbor-routes"
import { StarlingSong } from "./starling-song"
import styles from "./harbor-walk.module.css"

type Props = {
  save: TideSave
  pending: boolean
  act: (action: OutingAction) => void
  meet?: (visit: HarborVisit) => void
  narrate?: (draft?: string) => void
  inputRef?: Ref<HTMLInputElement>
  disclosureRef?: RefObject<HTMLElement | null>
  onMap?: (open: boolean) => void
  onChoices?: () => void
  onJournal?: () => void
  decide?: (id: string) => void
  archive?: { order: string; setOrder: (order: string) => void }
}

export function HarborCommand({ save, pending, act, meet, narrate, decide, archive, inputRef, disclosureRef, onMap, onChoices, onJournal }: Props) {
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const here = save.outing
  const option = decide && suggestedMove(text, save)
  const visit = meet && harborVisit(text, save)
  const action = outingCommand(text, save)
  const seal = archive && archiveCommand(text, archive.order)
  const command = commandText(text)
  const showMap = ["show map", "explore the harbor map", "map"].includes(command)
  const navigation = onMap && (showMap || command === "fold map") ? () => onMap(showMap)
    : command === "choices" || (archive && command === "seals") ? onChoices
    : command === "journal" || command === "read saved scenes" ? onJournal
    : command === "return to ai story" ? narrate : undefined
  const hint = useId()
  return (
    <form className={styles.command} onSubmit={event => {
      event.preventDefault()
      if (pending || !text.trim()) return
      const disclosure = disclosureRef?.current
      if (disclosure && command === commandText(disclosure.textContent ?? "")) {
        setText("")
        disclosure.focus()
        disclosure.click()
        return
      }
      if (navigation) {
        setText("")
        navigation()
        return
      }
      if (option && decide) {
        setText("")
        decide(option.id)
        return
      }
      if (seal && archive) {
        if (seal.order !== undefined) archive.setOrder(seal.order)
        else if (seal.press) decide?.(seal.press)
      } else if (visit && meet) meet(visit)
      else if (action && action !== (here?.at ?? "story") &&
        !(action === "talk" && (here?.met || activeTrial(here))) &&
        !(action === "dance" && here?.danced) &&
        !(action === "duel" && (activeTrial(here) || here?.trial?.foe === 0)) &&
        (!(action === "spark" || action === "guard") || activeTrial(here))) {
        act(action)
      } else if (narrate && !action && !visit && !text.trim().startsWith("/")) {
        narrate(text.trim())
        return
      } else {
        setError(activeTrial(here) ? "Try “spark”, “guard” or “back”." :
          "Try “go to the bar”, “visit Moon Garden” or “walk to Harbor Docks”. Choose Back to resume your quest.")
        return
      }
      setText("")
      setError("")
    }}>
      <div>
        <input ref={inputRef} aria-label="Explore Tideglass" aria-describedby={hint} aria-invalid={!!error}
          onKeyDown={event => { if (event.nativeEvent.isComposing && event.key === "Enter") event.preventDefault() }} maxLength={narrate ? 2000 : 120} value={text}
          onChange={event => { setText(event.target.value); setError("") }}
          disabled={pending} placeholder={activeTrial(here) ? "Spark, guard or back…" : "Go to the bar, visit the garden…"} />
        <button type="submit" aria-label="Do this in Tideglass" disabled={pending || !text.trim()}>
          <ArrowRight aria-hidden size={20} />
        </button>
      </div>
      <small id={hint}>
        {archive ? "Type a seal name, Undo, or Press the seals." : "Type an action by name or choose a numbered reply."}
      </small>
      {option && <p role="status">{option.label} · {option.stake}</p>}
      {narrate && text.trim() && !navigation && !option && !visit && !action && !seal &&
        <p>Continue with this text in the AI story. Review it before sending.</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

export function HarborWalk({save, hero, look, ancestry, pending, act, narrate, onJournal}: Props & {
  hero: string; look?: string; ancestry?: string
}) {
  const trip = save.outing
  const routesPanel = useRef<HTMLDetailsElement>(null)
  const song = useRef<HTMLButtonElement>(null)
  if (!trip || trip.at === "story") return null
  const { at, trial } = trip
  const { ally, place } = tideView(save)
  const dancing = at === "garden" && save.moves[2] === "dance"
  const inBar = at === "tavern"
  const duel = inBar && !!trial
  const won = trial?.foe === 0
  const lost = trial?.light === 0
  const companion = inBar ? "Miri" : at === "tower" ? "Orren Vale" : at === "quay" ? "Mara" : ally.name
  const routes = !activeTrial(trip) && (
    <details ref={routesPanel} className={styles.routes}>
      <summary>Explore the harbor map</summary>
      <HarborRoutes at={at} look={look} ancestry={ancestry} travel={act} pending={pending} />
    </details>
  )
  const command = (
    <HarborCommand save={save} pending={pending} act={act} narrate={narrate} onJournal={onJournal} disclosureRef={song}
      onMap={activeTrial(trip) ? undefined : open => {
        if (routesPanel.current) routesPanel.current.open = open
      }} />
  )
  const button = (id: OutingAction, label: string, detail?: string) => (
    <button type="button" disabled={pending} onClick={() => act(id)}>
      {label}{detail && <small>{detail}</small>}
    </button>
  )
  if (dancing && trip.danced) return (
    <div className={styles.date}>
      <HarborDate hero={hero} look={look} ancestry={ancestry} ally={ally.name}
        decision={trip.date} choose={act} pending={pending} />
      {button("story", "Back to " + placeLabel(place))}
      {routes}
      {command}
    </div>
  )
  return (
    <div className={styles.walk}>
      <WorldScene location={placeLabel(stops[at])} place={at} hero={hero} look={look} ancestry={ancestry}
        companion={duel ? undefined : companion} together={dancing}
        beat={String(trip.revision)}
        item={inBar && won ? charm : dancing && trip.danced ? "Pear blossom" : undefined}
        battle={duel && trial && (!won && !lost || trial.die !== 0) ? {
          enemy: ward, boss: true, hp: trial.foe, maxHp: 8,
          event: won ? "victory" : lost ? "defeat" : !trial.die ? "ready" :
            trial.last === "spark" && trial.die < 7 ? "miss" : "hit",
        } : undefined} />
      <article>
        <small>Tideglass Harbor · {pending ? "Saving…" : "Saved"}</small>
        <h1 tabIndex={-1}>{placeLabel(stops[at])}</h1>
        <div aria-live="polite">
          {duel && trial ? <>
            <strong>Your light {trial.light}/5 · {ward} {trial.foe}/8{trial.die > 0 && " · d20 rolled " + trial.die}</strong>
            <p>{won ? "The shadow breaks into a flock of glass birds. One folds its wings in your palm. You earned the Starling charm." :
              lost ? "Your last candle gutters out. Miri lights a fresh wick. “Another round? The tide won’t mind.”" :
              !trial.die ? "A shadow rises from Miri’s lantern. Empty its eight lights before it blows out your five. Only the lantern is at stake." :
              trial.last === "guard" ? "A wave breaks on your ward. The reflected light chips the shadow." :
              trial.die < 7 ? "The shadow swallows your spark and snuffs two candles." :
              "Your spark catches in the shadow’s wings. A single candle goes dark."}</p>
          </> : <p>{inBar ? trip.met ?
            "Miri turns a silver lantern upside down. “A bird lives in that shadow. Bring it back into the light and it’ll sing the way home.”" :
            "You slip into the corner bar. A glass bird taps at the inside of the mirror. Miri, the keeper, offers you a seat." :
            at === "garden" ? dancing ?
            ally.name + " waits under the lanterns, one hand extended. “Still want that dance?”" :
            ally.name + " points to a silver path between the pear trees. “From here you can see every ferry light.”" :
            at === "tower" ? "Orren folds his charts away. “Below the tower is a bar with a singing mirror. Ask Miri about the bird.”" :
            "Mara leans over the rail. “Follow the blue lamps to the bar. If the mirror sings, tell Miri I sent you.”"}</p>}
        </div>
        {won && inBar && <StarlingSong save={save} buttonRef={song} />}
        {activeTrial(trip) ? <>
          {button("spark", "Cast spark", "Roll 7+ for 3 damage or 16+ for 5. A miss costs two lights.")}
          {button("guard", "Raise a ward", "Deal 1 or 2 damage. Only a roll below 8 costs a light.")}
        </> : inBar ? <>
          {!trip.met && !duel && button("talk", "Talk to Miri")}
          {!won && button("duel", lost ? "Relight the lantern" : "Challenge the Undertow", "A lantern duel · No AI turn or hero health spent")}
          {won && button("garden", "Follow the starling to Moon Garden")}
        </> : dancing && !trip.danced ? button("dance", "Take the offered hand") : button("tavern", "Go to the bar")}
        {button("story", "Back to " + placeLabel(place), activeTrial(trip) ? "Leave this lantern duel and reset the trial." : undefined)}
        {routes}
        {command}
      </article>
    </div>
  )
}
