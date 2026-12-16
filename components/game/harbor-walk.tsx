"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { charm, activeTrial, outingInstruction, ward, type OutingAction } from "@/lib/game/harbor-outing"
import { stops } from "@/lib/game/world-view"
import { suggestedMove } from "@/lib/game/tide-command"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import type { HarborVisit } from "./harbor-meeting"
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
  narrate?: (draft: string) => void
  decide?: (id: string) => void
}

export function HarborCommand({ save, pending, act, meet, narrate, decide }: Props) {
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const here = save.outing
  const option = decide && suggestedMove(text, save)
  const { step, ally } = tideView(save)
  return (
    <form className={styles.command} onSubmit={event => {
      event.preventDefault()
      if (pending || !text.trim()) return
      if (option && decide) {
        setText("")
        decide(option.id)
        return
      }
      const action = outingInstruction(text, here, save.moves[2] === "dance")
      const person = text.toLowerCase().trim().match(/^(?:i )?(?:talk|speak) (?:with|to) (ysra|orren|mara)[.!]?$/)?.[1]
      if (person && meet && (
        (step === 0 && person !== "mara") || (step === 1 && person === "orren") ||
        (step === 2 && ally.name.toLowerCase().startsWith(person)) ||
        ((step === 3 || step === 4) && person === "mara")
      )) meet(person as HarborVisit)
      else if (action && action !== (here?.at ?? "story") &&
        !(action === "talk" && (here?.met || activeTrial(here))) &&
        !(action === "dance" && here?.danced) &&
        !(action === "duel" && (activeTrial(here) || here?.trial?.foe === 0)) &&
        (!(action === "spark" || action === "guard") || activeTrial(here))) {
        act(action)
      } else if (narrate && !action && !person) {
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
        <input aria-label="Explore Tideglass" maxLength={narrate ? 2000 : 120} value={text}
          onChange={event => { setText(event.target.value); setError("") }}
          disabled={pending} placeholder={activeTrial(here) ? "Spark, guard or back…" : "Go to the bar, visit the garden…"} />
        <button type="submit" aria-label="Do this in Tideglass" disabled={pending || !text.trim()}>
          <ArrowRight aria-hidden size={20} />
        </button>
      </div>
      {option && <p role="status">{option.label} · {option.stake}</p>}
      {narrate && text.trim() && !option && !outingInstruction(text, here, save.moves[2] === "dance") &&
        <p>Continue with this text in the AI story. Review it before sending.</p>}
      {error && <p role="status">{error}</p>}
    </form>
  )
}

export function HarborWalk({save, hero, look, ancestry, pending, act, narrate}: Props & {
  hero: string; look?: string; ancestry?: string
}) {
  const trip = save.outing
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
    <details className={styles.routes}>
      <summary>Explore the harbor map</summary>
      <HarborRoutes at={at} look={look} ancestry={ancestry} travel={act} pending={pending} />
    </details>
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
      <HarborCommand save={save} pending={pending} act={act} narrate={narrate} />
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
        {won && inBar && <StarlingSong save={save} />}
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
        <HarborCommand save={save} pending={pending} act={act} narrate={narrate} />
      </article>
    </div>
  )
}
