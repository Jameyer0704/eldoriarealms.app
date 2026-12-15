"use client"

import { useRef, useState } from "react"
import { ArrowRight, BookOpen, Compass, Dices, Gem, ScrollText } from "lucide-react"
import { tideCast, tidePlaces, tideView, watches, type TideSave } from "@/lib/game/tideglass"
import { TideMap } from "./tide-map"
import styles from "./tideglass.module.css"

export function TideJournal({ save }: { save: TideSave }) {
  const view = tideView(save)
  return (
    <div className={styles.journal}>
      <h3>
        <Gem aria-hidden /> Relics
      </h3>
      {view.item ? (
        <p>
          <strong>
            {view.item.name} · {view.spent ? "Offered" : "Kept"}
          </strong>
          <br />
          {view.item.effect}
        </p>
      ) : (
        <p>Your satchel is empty.</p>
      )}
      <h3>
        <Compass aria-hidden /> Witnesses
      </h3>
      {tideCast.map((person) => (
        <p key={person.name}>
          <strong>
            {person.name}, {person.age} · {person.role}
          </strong>
          <br />
          {person.aim}
          <br />
          <span>
            {tidePlaces[person.route[Math.min(4, view.step)]]} ·{" "}
            {view.item && view.ally === person
              ? view.tie
              : save.moves[2] === "defy"
                ? "Witness"
                : "Acquaintance"}
          </span>
        </p>
      ))}
      <h3>
        <ScrollText aria-hidden /> Decisions
      </h3>
      {!view.step && <p>Choose who takes the register.</p>}
      {view.journal.map((line, i) => (
        <p key={line}>
          <strong>
            {watches[i]} · {tidePlaces[i]}
          </strong>
          <br />
          {line}
        </p>
      ))}
    </div>
  )
}

export function Tideglass({
  initial,
  hero,
  onChoose,
  onCourt,
  exitHref = "/",
}: {
  initial: TideSave
  hero: string
  onChoose: (step: number, action: string) => Promise<{ save: TideSave; stale: boolean }>
  onCourt: () => void
  exitHref?: string
}) {
  const [save, setSave] = useState(initial)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState(false)
  const [stale, setStale] = useState(false)
  const [journal, setJournal] = useState(false)
  const lock = useRef(false)
  const title = useRef<HTMLHeadingElement>(null)
  const view = tideView(save)
  const choose = async (action: string) => {
    if (lock.current) return
    lock.current = true
    setPending(true)
    setFailure(false)
    try {
      const next = await onChoose(view.step, action)
      if (next.save.moves.length === 5) {
        onCourt()
        return
      }
      setSave(next.save)
      setStale(next.stale)
      requestAnimationFrame(() => {
        title.current?.focus({ preventScroll: true })
        window.scrollTo(0, 0)
      })
    } catch {
      setFailure(true)
    }
    lock.current = false
    setPending(false)
  }
  return (
    <main className={styles.world}>
      <div className={styles.shell}>
        <header className={styles.bar}>
          <span className="truncate font-display text-xl">Tideglass</span>
          <button
            type="button"
            aria-expanded={journal}
            aria-controls="tide-journal"
            onClick={() => setJournal(!journal)}
          >
            <BookOpen aria-hidden size={17} />
            {journal ? "Story" : "Journal"}
          </button>
          {pending ? <span role="status">Saving…</span> : <a href={exitHref}>Save & exit</a>}
        </header>
        <div id="tide-journal" hidden={!journal}>
          {journal && <TideJournal save={save} />}
        </div>
        {!journal && (
          <div className={styles.spread}>
            <aside className="min-w-0">
              <TideMap key={view.step} step={view.step} />
              <div className={styles.caption}>
                <span className="truncate">
                  {hero} · {view.watch}
                </span>
                <span role="status">{view.step ? "Saved" : "Autosave on"}</span>
              </div>
              {view.item && (
                <div className={styles.relic} key={view.item.name}>
                  <Gem aria-hidden size={25} />
                  <div>
                    <strong>{view.item.name}</strong>
                    <p>{view.spent ? "Offered to the lens" : view.item.effect}</p>
                  </div>
                </div>
              )}
            </aside>
            <article className={styles.story} key={view.step}>
              <p className={styles.kicker}>
                Llerivalen · {view.step === 4 ? "Epilogue" : `Watch ${view.step + 1} of 4`}
              </p>
              <h1 ref={title} tabIndex={-1}>
                {view.place}
              </h1>
              {stale && (
                <p role="status">Another tab already saved that choice. Showing the latest page.</p>
              )}
              {view.step > 0 && (
                <div className={styles.result}>
                  {view.step === 2 && save.die ? <Dices aria-hidden /> : null}
                  {view.journal[view.step - 1]}
                </div>
              )}
              <p>{view.scene}</p>
              <p>{view.dialogue}</p>
              {view.step === 3 && !view.canRestore && (
                <p className={styles.result}>
                  {view.proof
                    ? "A rival won’t sign a joint petition."
                    : "The petition needs all twelve names."}
                </p>
              )}
              {failure && (
                <div role="alert" className={styles.result}>
                  Couldn’t confirm that choice. Reopen to check the last save, or retry your choice
                  below.
                  <button
                    type="button"
                    className="min-h-11 underline"
                    onClick={() => window.location.reload()}
                  >
                    Reopen
                  </button>
                </div>
              )}
              <div className={styles.actions} aria-label="Choose your next move" role="group">
                {view.choices.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={pending}
                    onClick={() => void choose(option.id)}
                  >
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.stake}</small>
                    </span>
                    {option.id === "align" ? <Dices aria-hidden /> : <ArrowRight aria-hidden />}
                  </button>
                ))}
              </div>
            </article>
          </div>
        )}
      </div>
    </main>
  )
}
