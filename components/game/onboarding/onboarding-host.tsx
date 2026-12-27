"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { tooltipCopy, type GuidanceMode, type LearnTooltipId } from "@/lib/game/content/rules-glossary"
import {
  LEARN_FIGHT_HOOK_EVENT,
  LEARN_SIGNAL_EVENT,
  TUTORIAL_DICE_EXPLAIN,
  TUTORIAL_FIGHT_EXPLAIN,
  TUTORIAL_NEXT_EXPLAIN,
  TUTORIAL_OFFER_BODY,
  TUTORIAL_OFFER_TITLE,
  advanceTutorialQuest,
  applyLearnSignal,
  classifyHotspotInteract,
  classifyUiLabel,
  currentTutorialStep,
  defaultLearnProgress,
  dismissTooltip,
  emptyTutorialSnapshot,
  isMoveKey,
  isRivervaleSliceLocation,
  learnStorageKey,
  markTooltipSeen,
  nextUnseenTooltip,
  parseLearnProgress,
  shouldRepeatHint,
  skipTutorialProgress,
  startTutorialProgress,
  textMentionsAdvantage,
  textMentionsSavingThrow,
  tooltipsTriggeredByContext,
  tutorialStepCopy,
  withGuidance,
  type LearnProgress,
  type LearnSignal,
  type LearnWorldSnapshot,
} from "@/lib/world2d/tutorial"
import { WORLD2D_NEAR_HOTSPOT_EVENT } from "@/lib/world2d/player/persist"
import { ControlsOverlay } from "./controls-overlay"
import { GlossaryPanel } from "./glossary-panel"
import { GuidancePicker } from "./guidance-picker"
import { RulesTooltip } from "./rules-tooltip"
import styles from "./onboarding.module.css"

const NEAR_HOTSPOT_EVENT = WORLD2D_NEAR_HOTSPOT_EVENT

function loadProgress(sessionId: string): LearnProgress {
  try {
    const raw = window.localStorage.getItem(learnStorageKey(sessionId))
    if (!raw) return defaultLearnProgress()
    return parseLearnProgress(JSON.parse(raw) as unknown)
  } catch {
    return defaultLearnProgress()
  }
}

function saveProgress(sessionId: string, progress: LearnProgress) {
  try {
    window.localStorage.setItem(learnStorageKey(sessionId), JSON.stringify(progress))
  } catch {
    /* private mode: keep in-memory only */
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable
}

function isVisible(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const rect = el.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

export function OnboardingHost({
  sessionId,
  locationId,
  hitPoints,
  armorClass,
}: {
  sessionId: string
  locationId?: string | null
  hitPoints?: number
  armorClass?: number
}) {
  const searchParams = useSearchParams()
  const forceRivervale = searchParams.get("learn") === "rivervale"
  const [progress, setProgress] = useState<LearnProgress>(defaultLearnProgress)
  const [, setSnapshot] = useState<LearnWorldSnapshot>(() =>
    emptyTutorialSnapshot(locationId ?? "loc-lantern-bridge"),
  )
  const [helpOpen, setHelpOpen] = useState(false)
  const [glossaryOpen, setGlossaryOpen] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [activeTooltip, setActiveTooltip] = useState<LearnTooltipId | null>(null)
  const [ready, setReady] = useState(false)
  const nearHotspotRef = useRef<string | null>(null)
  const seenDom = useRef({ d20: false, combat: false, journal: false })

  const persist = useCallback(
    (next: LearnProgress) => {
      setProgress(next)
      saveProgress(sessionId, next)
    },
    [sessionId],
  )

  useEffect(() => {
    persist(loadProgress(sessionId))
    setReady(true)
  }, [persist, sessionId])

  const inRivervale = isRivervaleSliceLocation(locationId) || forceRivervale
  const step = currentTutorialStep(progress.quest)
  const copy = step ? tutorialStepCopy(step.id, progress.guidance) : null

  const applySignal = useCallback(
    (signal: LearnSignal) => {
      setSnapshot((prev) => {
        const nextSnap = applyLearnSignal(
          { ...prev, locationId: locationId ?? prev.locationId },
          signal,
        )
        setProgress((current) => {
          let next = current
          if (current.tutorialStatus === "active") {
            const quest = advanceTutorialQuest(current.quest, nextSnap, current.quest.updatedTurn + 1)
            next = {
              ...current,
              quest,
              tutorialStatus: quest.status === "complete" ? "complete" : current.tutorialStatus,
            }
          }
          const tooltipIds = tooltipsTriggeredByContext({
            sawD20: signal.type === "dice",
            sawAbilityCheck: signal.type === "dice",
            sawAc: signal.type === "fight",
            sawHp: signal.type === "fight",
            sawAdvantage: false,
            sawSavingThrow: false,
          })
          const unseen = nextUnseenTooltip(next, tooltipIds)
          if (unseen) {
            next = markTooltipSeen(next, unseen)
            setActiveTooltip(unseen)
          }
          saveProgress(sessionId, next)
          return next
        })
        return nextSnap
      })
    },
    [locationId, sessionId],
  )

  useEffect(() => {
    if (locationId) applySignal({ type: "visit", locationId })
  }, [applySignal, locationId])

  useEffect(() => {
    const overlayBlocksPlay = Boolean(activeTooltip || helpOpen || glossaryOpen || controlsOpen)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeTooltip && !glossaryOpen && !controlsOpen) {
        persist(dismissTooltip(progress, activeTooltip))
        setActiveTooltip(null)
        return
      }
      if (isTypingTarget(event.target)) return
      if (event.key === "g" || event.key === "G") {
        setGlossaryOpen(true)
        setProgress((current) => {
          const next = { ...current, glossaryOpened: true }
          saveProgress(sessionId, next)
          return next
        })
      }
      if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
        setControlsOpen(true)
      }
      if (overlayBlocksPlay) return
      if (isMoveKey(event.key)) applySignal({ type: "move" })
      if (event.key === "e" || event.key === "E") {
        const classified = classifyHotspotInteract(nearHotspotRef.current)
        if (classified) applySignal(classified)
      }
    }
    const onHotspot = (event: Event) => {
      nearHotspotRef.current = (event as CustomEvent<string | null>).detail ?? null
    }
    const onLearn = (event: Event) => {
      const detail = (event as CustomEvent<LearnSignal>).detail
      if (detail?.type) applySignal(detail)
    }
    const onClick = (event: MouseEvent) => {
      if (overlayBlocksPlay) return
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const button = target.closest("button, a, [role='button']")
      const label = button?.textContent ?? target.getAttribute("aria-label") ?? ""
      const classified = classifyUiLabel(label)
      if (classified) applySignal(classified)
      if (label.toLowerCase().includes("interact")) {
        const hotspot = classifyHotspotInteract(nearHotspotRef.current)
        if (hotspot) applySignal(hotspot)
      }
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener(NEAR_HOTSPOT_EVENT, onHotspot)
    window.addEventListener(LEARN_SIGNAL_EVENT, onLearn)
    window.addEventListener("click", onClick)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(NEAR_HOTSPOT_EVENT, onHotspot)
      window.removeEventListener(LEARN_SIGNAL_EVENT, onLearn)
      window.removeEventListener("click", onClick)
    }
  }, [activeTooltip, applySignal, controlsOpen, glossaryOpen, helpOpen, persist, progress, sessionId])

  useEffect(() => {
    const scan = () => {
      const d20 = document.querySelector("[data-testid='d20-roll-banner']")
      const combat = document.querySelector("[data-testid='explore-combat-overlay']")
      const journal = document.getElementById("journal-quests")
      const text = document.body.innerText
      if (d20 && !seenDom.current.d20) {
        seenDom.current.d20 = true
        applySignal({ type: "dice", skill: "Perception", dc: 10, success: true })
      }
      if (combat && !seenDom.current.combat) {
        seenDom.current.combat = true
        applySignal({ type: "fight" })
      }
      if (isVisible(journal) && !seenDom.current.journal) {
        seenDom.current.journal = true
        applySignal({ type: "journal" })
      }
      setProgress((current) => {
        const extra: LearnTooltipId[] = []
        const holdSheetTips =
          inRivervale && (current.tutorialStatus === "offered" || current.tutorialStatus === "active")
        if (!holdSheetTips && typeof hitPoints === "number") extra.push("hp")
        if (!holdSheetTips && typeof armorClass === "number") extra.push("ac")
        if (textMentionsAdvantage(text)) extra.push("advantage")
        if (textMentionsSavingThrow(text)) extra.push("saving_throw")
        if (d20) extra.push("d20", "ability_check")
        const unseen = nextUnseenTooltip(current, extra)
        if (!unseen) return current
        const next = markTooltipSeen(current, unseen)
        setActiveTooltip((open) => open ?? unseen)
        saveProgress(sessionId, next)
        return next
      })
    }
    scan()
    const observer = new MutationObserver(scan)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [applySignal, armorClass, hitPoints, inRivervale, progress.tutorialStatus, sessionId])

  const startTutorial = () => {
    persist({
      ...progress,
      tutorialStatus: "active",
      quest: startTutorialProgress(),
    })
    setSnapshot(emptyTutorialSnapshot(locationId ?? "loc-lantern-bridge"))
  }

  const skipTutorial = () => {
    persist({
      ...progress,
      tutorialStatus: "skipped",
      quest: skipTutorialProgress(progress.quest),
    })
  }

  const acknowledgeFight = () => {
    window.dispatchEvent(
      new CustomEvent(LEARN_FIGHT_HOOK_EVENT, {
        detail: { source: "learn-tutorial", stub: true, locationId },
      }),
    )
    applySignal({ type: "fight" })
  }

  const showOffer = inRivervale && progress.tutorialStatus === "offered" && ready
  const showActive = progress.tutorialStatus === "active" && !!step && !!copy
  const showRepeatHint =
    showActive && copy?.hint && shouldRepeatHint(progress.guidance, progress.hintsShown)

  const tooltip = useMemo(
    () => (activeTooltip ? tooltipCopy(activeTooltip) : null),
    [activeTooltip],
  )

  return (
    <>
      <div className={styles.dock} data-testid="learn-onboarding-dock">
        {activeTooltip && tooltip && !helpOpen && !glossaryOpen && !controlsOpen ? (
          <RulesTooltip
            tooltipId={activeTooltip}
            onDismiss={() => {
              persist(dismissTooltip(progress, activeTooltip))
              setActiveTooltip(null)
            }}
          />
        ) : null}

        {showOffer && !activeTooltip && !helpOpen && !glossaryOpen && !controlsOpen ? (
          <section className={styles.card} data-testid="learn-tutorial-offer" aria-labelledby="learn-offer-title">
            <p className={styles.kicker}>Optional welcome</p>
            <h2 id="learn-offer-title" className={styles.title}>
              {TUTORIAL_OFFER_TITLE}
            </h2>
            <p className={styles.body}>{TUTORIAL_OFFER_BODY}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={startTutorial}>
                Start welcome
              </button>
              <button type="button" className={styles.ghost} onClick={skipTutorial}>
                Skip
              </button>
            </div>
          </section>
        ) : null}

        {showActive && copy && !activeTooltip && !helpOpen && !glossaryOpen && !controlsOpen ? (
          <section
            className={styles.card}
            data-testid="learn-tutorial-card"
            aria-labelledby="learn-step-title"
          >
            <p className={styles.kicker}>Lantern Bridge welcome</p>
            <h2 id="learn-step-title" className={styles.title}>
              {copy.title}
            </h2>
            <p className={styles.body}>{copy.body}</p>
            {step?.id === "learn_dice" ? <p className={styles.hint}>{TUTORIAL_DICE_EXPLAIN}</p> : null}
            {step?.id === "learn_fight" ? <p className={styles.hint}>{TUTORIAL_FIGHT_EXPLAIN}</p> : null}
            {step?.id === "learn_next" ? <p className={styles.hint}>{TUTORIAL_NEXT_EXPLAIN}</p> : null}
            {showRepeatHint ? <p className={styles.hint}>{copy.hint}</p> : null}
            <div className={styles.actions}>
              {step?.id === "learn_dice" ? (
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => applySignal({ type: "dice", skill: "Perception", dc: 10, success: true })}
                >
                  I understand the roll
                </button>
              ) : null}
              {step?.id === "learn_fight" ? (
                <button type="button" className={styles.primary} onClick={acknowledgeFight}>
                  Mark the fight hook
                </button>
              ) : null}
              {step?.id === "learn_next" ? (
                <button type="button" className={styles.primary} onClick={() => applySignal({ type: "next" })}>
                  Finish welcome
                </button>
              ) : null}
              <button type="button" className={styles.ghost} onClick={skipTutorial}>
                Skip welcome
              </button>
            </div>
          </section>
        ) : null}

        {helpOpen && !glossaryOpen && !controlsOpen ? (
          <section className={styles.card} data-testid="learn-help-card" aria-label="Help">
            <p className={styles.kicker}>Help</p>
            <h2 className={styles.title}>Need a rule?</h2>
            <GuidancePicker
              value={progress.guidance}
              onChange={(mode: GuidanceMode) => persist(withGuidance(progress, mode))}
            />
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => {
                  setGlossaryOpen(true)
                  persist({ ...progress, glossaryOpened: true })
                }}
              >
                Glossary
              </button>
              <button
                type="button"
                className={styles.ghost}
                onClick={() => {
                  setControlsOpen(true)
                  persist({ ...progress, controlsSeen: true })
                }}
              >
                Controls
              </button>
              <button type="button" className={styles.ghost} onClick={startTutorial}>
                Replay welcome
              </button>
              <button type="button" className={styles.ghost} onClick={() => setHelpOpen(false)}>
                Close help
              </button>
            </div>
          </section>
        ) : null}

        <button
          type="button"
          className={styles.helpButton}
          data-testid="learn-help-button"
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen((open) => !open)}
        >
          Help
        </button>
      </div>

      {glossaryOpen ? <GlossaryPanel onClose={() => setGlossaryOpen(false)} /> : null}
      {controlsOpen ? <ControlsOverlay onClose={() => setControlsOpen(false)} /> : null}
    </>
  )
}
