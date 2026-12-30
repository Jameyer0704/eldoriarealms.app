"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  ArrowDown,
  Bell,
  Check,
  HeartHandshake,
  ArrowRight,
  BookOpen,
  Dices,
  Gem,
  Map as MapIcon,
  ScrollText,
} from "lucide-react"
import { checkChoice, pendingChoice, rememberChoice } from "@/lib/game/tide-recovery"
import type { CourtPostscript } from "@/lib/game/court-postscript"
import { courtLetter } from "@/lib/game/court-letter"
import { voyageJournal } from "@/lib/game/voyage-journal"
import { CourtCrossing } from "./court-crossing"
import { VoyageLog } from "./voyage-log"
import { isTideComplete, tideView, type TideSave } from "@/lib/game/tideglass"
import { ArchiveMap, ArchivePress } from "./archive-press"
import { WitnessWindow } from "./witness-window"
import { TideMap } from "./tide-map"
import { TideLens } from "./tide-lens"
import { HarborStage } from "./harbor-stage"
import { WorldScene } from "./world-scene"
import { backdropFor } from "@/lib/game/world-view"
import { HarborCommand, HarborWalk } from "./harbor-walk"
import { outingCode, type OutingAction } from "@/lib/game/harbor-outing"
import { HarborTrail } from "./quest-path"
import { navigateButtons } from "./command-form"
import type { HarborVisit } from "@/lib/game/tide-command"
import { HarborMeeting } from "./harbor-meeting"
import { QuayInterlude } from "./quay-interlude"
import styles from "./tideglass.module.css"

function watchAtlasWidth(update: () => void) {
  window.addEventListener("resize", update)
  return () => window.removeEventListener("resize", update)
}

export function CourtNote({
  note,
  blocked,
  draft,
}: {
  note: NonNullable<CourtPostscript>
  blocked: boolean
  draft: (text: string) => void
}) {
  const morning = note.returnLetter
  return (
    <details className={styles.letter}>
      <summary>Postscript from {note.name}{note.crossing && " · The borrowed hour"}</summary>
      <div>
        <small>{note.heading}</small>
        <p>{note.message}</p>
        <em>— {note.name}</em>
        {note.crossing ? (
          <CourtCrossing scene={note.crossing} blocked={blocked} draft={draft} />
        ) : (
          <div className={styles.actions}>
            <button type="button" disabled={blocked} data-reply={note.deferred ? "Return to the invitation" : "Draft the next step"} onClick={() => draft(note.draft)}>
              <span>
                <strong>
                  {note.deferred ? "Return to the invitation" : "Draft the next step"}
                </strong>
                <small>{note.draft}</small>
              </span>
            </button>
          </div>
        )}
        {morning && (
          <div className={styles.actions}>
            <span>Next morning · {note.name}</span>
            <p>{morning.news} {morning.reply}</p>
            {morning.answered ? (
              <small>Reply delivered · The borrowed hour is complete.</small>
            ) : (
              <button type="button" disabled={blocked} data-reply="Draft a personal reply" onClick={() => draft(morning.draft)}>
                <span>
                  <strong>Draft a personal reply</strong>
                  <small>{morning.draft}</small>
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </details>
  )
}

export function TideJournal({
  save,
  note,
  onReply,
  blocked,
}: {
  save: TideSave
  note?: CourtPostscript
  onReply?: (text: string) => void
  blocked?: boolean
}) {
  const letter = courtLetter(save)
  const view = tideView(save)
  const watch = Math.min(view.second ? 8 : 4, view.step)
  const voyage = voyageJournal(save, note)
  return (
    <div className={styles.journal}>
      <HarborTrail save={save} />
      <p className={styles.bookmark}>
        {view.place === "Salt Archive" ? "" : view.chapter + " · "}
        {placeLabel(view.place)} · {view.watch}
      </p>
      {letter && (
        <details className={styles.letter}>
          <summary>Letter from {letter.name}</summary>
          <div>
            <small>
              {letter.heading} · {letter.seal}
            </small>
            <p>
              {letter.opening} {letter.news}
            </p>
            <p>{letter.question}</p>
            <em>— {letter.name}</em>
            {onReply && (
              <small>
                Send either draft as written to receive a postscript after the narrator replies. You
                can also write your own turn.
              </small>
            )}
            {onReply && (
              <div className={styles.actions}>
                {[letter.reply, letter.defer].map((draft, index) => (
                  <button
                    type="button"
                    key={draft}
                    disabled={blocked}
                    data-reply={index === 0 ? "Draft a reply" : "Ask for time"}
                    onClick={() => onReply(draft)}
                  >
                    <span>
                      <strong>{index === 0 ? "Draft a reply" : "Ask for time"}</strong>
                      <small>{draft}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </details>
      )}
      <VoyageLog voyage={voyage} expanded />
      <h3>
        <Gem aria-hidden /> Relics
      </h3>
      {view.evidence && (
        <p>
          <strong>{view.evidence.item} · Evidence</strong>
          <br />
          {view.evidence.record}
        </p>
      )}
      {view.archive?.correct && (
        <p>
          <strong>
            Mirror writ ·{" "}
            {view.writKept
              ? "Kept"
              : view.witnessWatch?.decision === "exchange"
                ? "Exchanged"
                : "Filed"}
          </strong>
          <br />
          {view.archive.decision === "mirror"
            ? "The routes have been redacted."
            : view.witnessWatch?.decision === "exchange"
              ? `Sealed in place of ${view.ally.name}.`
              : "A copy of your page, safe from the tide."}
        </p>
      )}
      {view.silver && (
        <p>
          <strong>
            Silver clapper · {view.broken ? "Broken" : view.silverPledged ? "Deposited" : "Kept"}
          </strong>
          <br />
          {view.broken
            ? "The memory toll is over."
            : view.silverPledged
              ? "Held as surety at court."
              : watch < 8
                ? "Break at Harbor Docks to end the toll."
                : !view.complete && view.step <= 10 && !view.archive?.correct
                  ? "Can secure a hearing in the archive."
                  : "A keepsake from the drowned bell."}
        </p>
      )}
      {view.item ? (
        <p>
          <strong>
            {view.item.name} · {view.spent ? "Spent" : "Kept"}
          </strong>
          <br />
          {view.itemNote}
        </p>
      ) : (
        <p>Your satchel is empty.</p>
      )}
      <h3>
        <HeartHandshake aria-hidden /> Witnesses
      </h3>
      {voyage.people.map((person) => (
        <p key={person.name}>
          <strong>
            {person.name}, {person.age} · {person.role}
          </strong>
          <br />
          {person.detail}
          <br />
          <span>{placeLabel(person.whereabouts)}</span>
        </p>
      ))}
    </div>
  )
}

export function Tideglass({
  initial,
  hero,
  look,
  ancestry,
  onChoose,
  onCourt,
  onNarrate,
  sessionId,
  readSave,
  exitHref = "/",
}: {
  initial: TideSave
  hero: string
  look?: string
  ancestry?: string
  onChoose: (step: number, action: string) => Promise<{ save: TideSave; stale: boolean }>
  onCourt: () => void
  onNarrate?: (save: TideSave, draft?: string) => void
  sessionId?: string
  readSave?: (sessionId: string) => Promise<TideSave | undefined>
  exitHref?: string
}) {
  const [save, setSave] = useState(initial)
  const [visit, setVisit] = useState<HarborVisit | null>(null)
  const [checking, setChecking] = useState(false)
  const [saving, setPending] = useState(false)
  const pending = checking || saving
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)
  const warning = useRef<HTMLDivElement>(null)
  const [stale, setStale] = useState(false)
  const [journal, setJournal] = useState(false)
  const mobile = useSyncExternalStore(watchAtlasWidth, () => window.innerWidth < 768, () => false)
  const [mapFolded, setMapFolded] = useState<boolean | null>(null)
  const [foldedClue, setFoldedClue] = useState<number | null>(null)
  const decisions = useRef<HTMLDivElement>(null)
  const commandInput = useRef<HTMLInputElement>(null)
  const quayNote = useRef<HTMLElement>(null)
  const [order, setOrder] = useState("")
  const lock = useRef(false)
  const title = useRef<HTMLHeadingElement>(null)
  const journalTitle = useRef<HTMLHeadingElement>(null)
  const view = tideView(save)
  const phoneOpening = mobile && view.step <= 4
  const phoneLens = mobile && view.step === 1
  const exploring = save.outing && save.outing.at !== "story"
  const saveStatus = unconfirmed ? "Check save" : pending ? "Pending" : view.step ? "Saved" : "Autosave on"
  // A clue needed to solve a puzzle should not inherit a folded travel map.
  const showingClue = Boolean(
    (view.witnessWatch && !view.witnessWatch.decision) ||
      (view.quayHint && !view.evidence) ||
      view.step === 9 ||
      view.step === 10,
  )
  const folded = phoneOpening || (showingClue ? foldedClue === view.step : (mapFolded ?? mobile))
  const readingOnly = folded && !mobile
  const returnToStory = () => {
    setJournal(false)
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  const openJournal = () => {
    setJournal(true)
    requestAnimationFrame(() => {
      journalTitle.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  const focusChoices = () => {
    const panel = decisions.current
    panel?.querySelector<HTMLButtonElement>("button:enabled")?.focus({ preventScroll: true })
    panel?.scrollIntoView({ block: "center" })
  }
  // The article is keyed by step. Wait for React to attach the new heading
  // before focusing it, even when a save resolves ahead of the next paint.
  const previousStep = useRef<number | null>(null)
  useLayoutEffect(() => {
    const previous = previousStep.current
    previousStep.current = view.step
    // Leave browser scroll restoration alone on an existing save.
    if (previous === view.step || (previous === null && view.step > 0)) return
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [view.step])
  useLayoutEffect(() => {
    if (unconfirmed) warning.current?.focus()
  }, [unconfirmed])
  useEffect(() => {
    if (!sessionId || !readSave || lock.current) return
    const action = pendingChoice(sessionId, initial)
    if (!action) return
    const controller = new AbortController()
    const { signal } = controller
    setChecking(true)
    const timeout = window.setTimeout(() => {
      controller.abort()
      setUnconfirmed(action)
      setChecking(false)
    }, 10000)
    if (initial.moves.length === 9 && !action.startsWith("@")) setOrder(action)
    void checkChoice(initial, () => readSave(sessionId), signal)
      .catch(() => undefined)
      .then((current) => {
        if (signal.aborted) return
        window.clearTimeout(timeout)
        setChecking(false)
        if (!current) {
          setUnconfirmed(action)
          return
        }
        rememberChoice(sessionId, initial.moves.length)
        if (isTideComplete(current)) return onCourt()
        setStale(!action.startsWith("@") && current.moves[initial.moves.length] !== action)
        setSave(current)
        setUnconfirmed(null)
      })
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [sessionId, initial, onCourt, readSave])

  const choose = async (action: string) => {
    if (checking || lock.current) return
    rememberChoice(sessionId, view.step, action)
    lock.current = true
    setPending(true)
    setUnconfirmed(null)
    let timer: number | undefined
    try {
      const next = await Promise.race([
        onChoose(view.step, action),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(() => reject(new Error("Unconfirmed save")), 12_000)
        }),
      ])
      rememberChoice(sessionId, view.step)
      if (isTideComplete(next.save)) {
        onCourt()
        return
      }
      setSave(next.save)
      setStale(next.stale)
    } catch {
      setUnconfirmed(action)
    } finally {
      window.clearTimeout(timer)
    }
    lock.current = false
    setPending(false)
  }
  const explore = (action: OutingAction) => void choose(outingCode(action, save.outing))
  const setMapOpen = (open: boolean) => {
    if (showingClue) setFoldedClue(open ? null : view.step)
    else setMapFolded(!open)
  }
  const commandProps = {
    save, pending: pending || !!unconfirmed, act: explore, meet: setVisit,
    inputRef: commandInput,
    disclosureRef: quayNote,
    onChoices: focusChoices,
    onJournal: openJournal,
    onMap: (open: boolean) => {
      if (phoneOpening) {
        if (open) openJournal()
        return
      }
      setMapOpen(open)
      // On desktop the input moves between the atlas and the reading column.
      requestAnimationFrame(() => commandInput.current?.focus())
    },
    narrate: onNarrate ? (draft?: string) => onNarrate(save, draft) : undefined,
    decide: (id: string) => void choose(id),
    archive: view.step === 9 ? { order, setOrder } : undefined,
  }
  const lastStop = useRef(save.outing?.at ?? "story")
  useLayoutEffect(() => {
    const stop = save.outing?.at ?? "story"
    if (lastStop.current === stop) return
    lastStop.current = stop
    document.querySelector<HTMLElement>("#harbor-walk h1, article h1")?.focus({ preventScroll: true })
    window.scrollTo(0,0)
  }, [save.outing?.at])
  return (
    <main className={styles.world}>
      <div className={styles.shell}>
        <header className={styles.bar} data-opening-journal={phoneOpening && journal}>
          <span className={styles.bookTitle}>
            <span className={styles.seal} aria-hidden />
            <span>{view.chapter}</span>
          </span>
          <button
            type="button"
            disabled={pending}
            aria-expanded={journal}
            aria-controls="tide-journal"
            aria-describedby={phoneOpening && !journal ? "opening-journal-help" : undefined}
            onClick={() => {
              if (journal) returnToStory()
              else if (phoneOpening) openJournal()
              else setJournal(!journal)
            }}
          >
            <BookOpen aria-hidden size={17} />
            {journal ? "Story" : "Journal"}
          </button>
          {phoneOpening && !journal && (
            <span id="opening-journal-help" hidden>Map, saved scenes and relics</span>
          )}
          {pending ? (
            <span role="status">{checking ? "Checking save…" : "Saving…"}</span>
          ) : (
            <a href={exitHref}>{unconfirmed ? "Exit" : "Save & exit"}</a>
          )}
        </header>
        {onNarrate && !journal && <button type="button"
          className="min-h-11 text-sm text-amber-200 underline underline-offset-4"
          disabled={pending || !!unconfirmed} onClick={() => onNarrate(save)}>
          Return to AI story
        </button>}
        <div id="tide-journal" hidden={!journal}>
          {journal && (
            <>
              {view.step > 0 && view.step <= 4 && (
                <div className={styles.resume}>
                  <h2 tabIndex={-1} ref={journalTitle}>Saved scenes</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setJournal(false)
                      requestAnimationFrame(focusChoices)
                    }}
                  >
                    Back to choices <ArrowRight aria-hidden size={17} />
                  </button>
                </div>
              )}
              {view.step <= 4 && (
                <div className={styles.journalMap}>
                  <TideMap step={view.step} firstChoice={save.moves[0]} />
                </div>
              )}
              <TideJournal save={save} />
              {!phoneOpening && (
                <button className={styles.back} type="button" onClick={returnToStory}>
                  Return to {placeLabel(view.place)} <ArrowRight aria-hidden size={18} />
                </button>
              )}
            </>
          )}
        </div>
        {!journal && unconfirmed?.startsWith("@") && (
          <div role="alert" tabIndex={-1} ref={warning} className={styles.result}>
            Couldn’t confirm this stop.
            <button type="button" className="min-h-11 underline" onClick={() => void choose(unconfirmed)}>Check and retry</button>
          </div>
        )}
        {!journal && exploring && <div id="harbor-walk">
          <HarborWalk hero={hero} look={look} ancestry={ancestry} {...commandProps} />
        </div>}
        {!journal && !exploring && (
          <>
            <nav aria-label="Reading controls" className={styles.reading} data-opening={view.step <= 4}>
              {!phoneOpening && (
                <>
                  <button
                    type="button"
                    aria-expanded={!folded}
                    aria-controls="tide-atlas"
                    onClick={() => setMapOpen(folded)}
                  >
                    <MapIcon size={17} aria-hidden />
                    {folded ? "Show map" : "Fold map"}
                  </button>
                  <span role="status" className={styles.saveStatus}>
                    {!pending && !unconfirmed && view.step > 0 && <Check aria-hidden size={15} />}
                    {saveStatus}
                  </span>
                </>
              )}
              <button
                className={styles.jump}
                type="button"
                disabled={pending}
                onClick={focusChoices}
              >
                {view.step === 9 ? "Seals" : "Choices"} <ArrowDown size={16} aria-hidden />
              </button>
            </nav>
            <div className={readingOnly ? styles.readingPage : styles.spread}>
              <aside
                id="tide-atlas"
                className={styles.atlas}
                hidden={readingOnly}
                data-opening={view.step <= 4}
              >
                {view.step <= 4 && (
                  <HarborStage
                    step={view.step}
                    ferry={view.step ? save.moves[0] === "ferry" : undefined}
                    look={look}
                    hero={hero}
                    ancestry={ancestry}
                    pending={pending || !!unconfirmed}
                    onMeet={setVisit}
                    onDestination={() => setVisit("travel")}
                    onTavern={() => explore("tavern")}
                  />
                )}
                {!mobile && !readingOnly && view.step <= 4 && <HarborCommand {...commandProps} />}
                {view.step > 4 && !showingClue && (
                  <WorldScene place={backdropFor(view.place)} location={placeLabel(view.place)}
                    hero={hero} ancestry={ancestry} look={look} beat={String(view.step)}
                    companion={view.step === 6 ? "Neris" : view.ally.name}
                    item={view.evidence?.item ?? (view.silver && !view.broken && !view.silverPledged ? "Silver clapper" : undefined)} />
                )}
                {view.step > 4 && <div
                  hidden={folded}
                  className={!showingClue && mapFolded === null ? styles.defaultMap : undefined}
                >
                  {view.witnessWatch && !view.witnessWatch.decision ? (
                    <WitnessWindow captain={save.moves[0] === "ferry"} />
                  ) : view.step === 9 || view.step === 10 ? (
                    <ArchiveMap hall={view.step === 10} />
                  ) : (
                    <TideMap
                      key={view.step}
                      step={view.step}
                      firstChoice={save.moves[0]}
                      outcome={save.moves[7]}
                      quayHint={view.quayHint}
                    />
                  )}
                  {view.step > 0 && (
                    <div className={styles.caption}>
                      <span className="truncate">
                        {hero} · {view.watch}
                      </span>
                    </div>
                  )}
                </div>}
                {phoneLens && view.item ? (
                  <div className={styles.lensGift}>
                    <div className={styles.miniature}>
                      <TideLens relic={save.moves[0] === "ferry" ? "glass" : "seal"} />
                    </div>
                    <strong>{view.item.name}</strong>
                    <span>+{view.bonus} to align</span>
                  </div>
                ) : phoneOpening ? null : view.evidence ? (
                  <div className={styles.relic} key="evidence">
                    <Gem aria-hidden size={24} />
                    <div>
                      <strong>{view.evidence.item}</strong>
                      <p>Bring to the Sunken Court</p>
                    </div>
                  </div>
                ) : view.archive?.correct ? (
                  <div className={styles.relic} key={view.writKept ? "writ" : "sealed"}>
                    <ScrollText aria-hidden size={24} />
                    <div>
                      <strong>Mirror writ</strong>
                      <p>
                        {view.archive.decision === "mirror"
                          ? "Filed · Ferry routes redacted"
                          : view.witnessWatch?.decision === "exchange"
                            ? `Exchanged · ${view.ally.name} is free`
                            : view.witnessWatch && !view.witnessWatch.decision
                              ? "May stand in for a living witness."
                              : view.archive.decision
                                ? "Kept in your satchel"
                                : "File at the hearing to protect the routes."}
                      </p>
                    </div>
                  </div>
                ) : (
                  view.item && (
                    <div className={styles.relic} key={view.silver ? "silver" : view.item.name}>
                      {view.silver ? <Bell aria-hidden size={24} /> : <Gem aria-hidden size={24} />}
                      <div>
                        <strong>{view.silver ? "Silver clapper" : view.item.name}</strong>
                        <p>
                          {view.silverPledged
                            ? "Deposited at the hearing"
                            : view.broken
                              ? "Broken · The toll has ended"
                              : view.silver
                                ? view.step < 8
                                  ? "Break at the quay to end the toll."
                                  : view.step <= 10
                                    ? "Can secure a hearing in the archive."
                                    : "Kept as a memento."
                                : view.itemNote}
                        </p>
                      </div>
                    </div>
                  )
                )}
                {!phoneOpening && view.step >= 3 && (
                  <div className={styles.bond}>
                    <HeartHandshake aria-hidden size={20} />
                    {view.ally.name} · {view.tie}
                  </div>
                )}
              </aside>
              <article className={styles.story} key={view.step} data-opening={view.step === 0} data-lens={view.step === 1}>
                <p className={styles.kicker}>
                  {folded ? view.watch : "Llerivalen"} · {view.progress}
                  {phoneOpening && <span role="status"> · {saveStatus}</span>}
                </p>
                <h1 ref={title} tabIndex={-1}>
                  {placeLabel(view.place)}
                </h1>
                {stale && (
                  <p role="status">This tale already moved on. Showing the latest saved choice.</p>
                )}
                {view.step > 0 && !phoneLens && (
                  <div className={styles.result}>
                    {(view.step === 2 && save.die) || (view.step === 6 && save.diveDie) ? (
                      <Dices aria-hidden />
                    ) : null}
                    <div>
                      {!phoneOpening && view.step <= 4 && (
                        <button
                          className={styles.saved}
                          type="button"
                          disabled={pending}
                          aria-controls="tide-journal"
                          onClick={openJournal}
                        >
                          <BookOpen aria-hidden size={17} /> Read saved scenes
                        </button>
                      )}
                      {view.journal[view.step - 1]}
                      {view.step === 1 && readingOnly && <p>{view.item?.name} · {view.itemNote}</p>}
                    </div>
                  </div>
                )}
                <p className={styles.scene}>
                  {phoneLens
                    ? save.moves[0] === "ferry"
                      ? "All twelve crossed, nameless but alive. Ysra presses a bead of salt glass into your palm."
                      : "The ferry waits below. Orren puts his seal in your hand and opens the copper dome."
                    : view.scene}
                </p>
                <p className={styles.dialogue}>{view.dialogue}</p>
                {view.step === 3 && <QuayInterlude save={save} summaryRef={quayNote} />}
                {view.step === 3 && save.moves[2] === "dance" && !save.outing?.date && (
                  <button type="button" className="min-h-12 text-amber-200 underline underline-offset-4"
                    disabled={pending || !!unconfirmed} onClick={() => explore("garden")}>
                    Meet {view.ally.name} for a second dance in Moon Garden
                  </button>
                )}
                {view.step === 3 && !view.canRestore && (
                  <p className={styles.result}>
                    {view.proof
                      ? "A rival won’t sign a joint petition."
                      : "The petition needs all twelve names."}
                  </p>
                )}
                {unconfirmed && !unconfirmed.startsWith("@") && (
                  <div role="alert" ref={warning} tabIndex={-1} className={styles.result}>
                    Couldn’t confirm that choice. Reopen to check your save or retry the same
                    choice.
                    <button
                      type="button"
                      className="min-h-11 underline"
                      onClick={() => window.location.reload()}
                    >
                      Reopen
                    </button>
                  </div>
                )}
                <div ref={decisions}>
                  {view.roll && (
                    <details className={styles.rollHelp}>
                      <summary>How does this roll work?</summary>
                      <p>{view.roll.help}</p>
                    </details>
                  )}
                  {view.step === 9 ? (
                    <ArchivePress
                      order={order}
                      setOrder={setOrder}
                      options={view.choices}
                      pending={pending}
                      retry={!!unconfirmed}
                      choose={(choice) => void choose(choice)}
                    />
                  ) : (
                    <div className={styles.actions} aria-label="Choose your next move" role="group" onKeyDown={event => navigateButtons(event)}>
                      {view.step === 0 && (
                        <h2 className={styles.dilemma}>Who gets the register?</h2>
                      )}
                      {view.choices.map((option, index) => (
                        <button
                          key={option.id}
                          type="button"
                          disabled={pending || (!!unconfirmed && unconfirmed !== option.id)}
                          onClick={() => void choose(option.id)}
                        >
                          <span className={styles.numeral} aria-hidden>
                            {["I", "II", "III", "IV", "V"][index] ?? index + 1}
                          </span>
                          <span>
                            <strong>
                              {unconfirmed === option.id ? "Retry · " : ""}
                              {option.label}
                            </strong>
                            {view.roll && (option.id === "align" || option.id === "dive") && (
                              <small className={styles.odds}>{view.roll.odds}</small>
                            )}
                            <small>{option.stake}</small>
                          </span>
                          {option.id === "align" || option.id === "dive" ? (
                            <Dices aria-hidden />
                          ) : (
                            <ArrowRight aria-hidden />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {(mobile || readingOnly || view.step > 4) && <HarborCommand {...commandProps} />}
              </article>
            </div>
            {visit && !pending && !unconfirmed && view.step <= 4 && (
              <HarborMeeting actor={visit} save={save} hero={hero} look={look} ancestry={ancestry} onDismiss={() => setVisit(null)}
                onChoose={(action) => void choose(action)} />
            )}
          </>
        )}
      </div>
    </main>
  )
}
