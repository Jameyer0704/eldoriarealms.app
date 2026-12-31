"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  Backpack,
  BookOpen,
  CircleHelp,
  Map,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react"
import { LocationPlaque } from "@/components/hud/location-plaque"
import { GoldPill } from "@/components/hud/brass-pills"
import { PartyRail } from "@/components/hud/party-rail"
import styles from "./game-shell.module.css"
import "@/styles/eldoria-theme.css"
import {
  GAME_SHELL_DRAWERS,
  type GameShellDrawerId,
  type GameShellHeaderModel,
  type GameShellPartyMember,
  type GameShellSlots,
} from "./game-shell-types"
import { useGameShellViewport } from "./use-game-shell-viewport"
import { getAudioDirector } from "@/lib/audio/director"

const DRAWER_LABEL: Record<GameShellDrawerId, string> = {
  map: "Map",
  inventory: "Inventory",
  character: "Character",
  journal: "Journal",
  settings: "Settings",
}

type GameShellContextValue = {
  activeDrawer: GameShellDrawerId | null
  openDrawer: (id: GameShellDrawerId) => void
  closeDrawer: () => void
  toggleDrawer: (id: GameShellDrawerId) => void
  stageCollapsed: boolean
  toggleStage: () => void
  helpOpen: boolean
  openHelp: () => void
  closeHelp: () => void
  dialogueOpen: boolean
  openDialogue: () => void
  closeDialogue: () => void
}

const GameShellContext = createContext<GameShellContextValue | null>(null)

export function useGameShell(): GameShellContextValue {
  const value = useContext(GameShellContext)
  if (!value) {
    throw new Error("useGameShell must be used inside GameShell")
  }
  return value
}

export type GameShellProps = GameShellSlots & {
  headerModel?: GameShellHeaderModel
  partyMembers?: GameShellPartyMember[]
  defaultStageCollapsed?: boolean
  dialogueOpen?: boolean
  defaultDialogueOpen?: boolean
  onDialogueOpenChange?: (open: boolean) => void
  inCombat?: boolean
  className?: string
}

export function GameShellHeader({
  heroName,
  heroSrc,
  place,
  hp,
  gold,
}: GameShellHeaderModel) {
  return (
    <div className={styles.identity}>
      <div className={styles.hero} data-shell-hero="">
        {heroSrc ? (
          // Demo and play slots pass already-resolved portrait URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={heroSrc} alt="" />
        ) : (
          <span className={styles.heroFallback} aria-hidden>
            {heroName.slice(0, 1)}
          </span>
        )}
        <span className={styles.srOnly}>{heroName}</span>
      </div>
      <LocationPlaque place={place} />
      <p className={styles.place}>{place}</p>
      <div className={styles.stats}>
        <span className={styles.hp} data-shell-stat="hp">
          {hp}
        </span>
        <span className={styles.gold} data-shell-stat="gold">
          <GoldPill label={gold} />
        </span>
      </div>
    </div>
  )
}

function GameShellNav({
  activeDrawer,
  onOpen,
}: {
  activeDrawer: GameShellDrawerId | null
  onOpen: (id: GameShellDrawerId) => void
}) {
  const items: { id: GameShellDrawerId; icon: typeof Map }[] = [
    { id: "map", icon: Map },
    { id: "inventory", icon: Backpack },
    { id: "character", icon: UserRound },
    { id: "journal", icon: BookOpen },
    { id: "settings", icon: Settings },
  ]

  return (
    <>
      {items.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={`${styles.navBtn} ${activeDrawer === id ? styles.navBtnActive : ""}`}
          aria-label={DRAWER_LABEL[id]}
          aria-pressed={activeDrawer === id}
          onClick={() => onOpen(id)}
        >
          <Icon size={20} aria-hidden />
          <span>{DRAWER_LABEL[id]}</span>
        </button>
      ))}
    </>
  )
}

export function GameShell({
  header,
  stage,
  story,
  composer,
  nav,
  help,
  dialogue,
  drawers,
  headerModel,
  partyMembers,
  defaultStageCollapsed = false,
  dialogueOpen: dialogueOpenProp,
  defaultDialogueOpen = false,
  onDialogueOpenChange,
  inCombat = false,
  className,
}: GameShellProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const drawerTitleId = useId()
  const dialogueTitleId = useId()
  const [activeDrawer, setActiveDrawer] = useState<GameShellDrawerId | null>(null)
  const [stageCollapsed, setStageCollapsed] = useState(defaultStageCollapsed)
  const [helpOpen, setHelpOpen] = useState(false)
  const [uncontrolledDialogue, setUncontrolledDialogue] = useState(defaultDialogueOpen)
  const dialogueOpen = dialogueOpenProp ?? uncontrolledDialogue

  useGameShellViewport(rootRef)

  const setDialogueOpen = useCallback(
    (open: boolean) => {
      if (dialogueOpenProp === undefined) setUncontrolledDialogue(open)
      onDialogueOpenChange?.(open)
    },
    [dialogueOpenProp, onDialogueOpenChange],
  )

  const closeDrawer = useCallback(() => setActiveDrawer(null), [])
  const openDrawer = useCallback((id: GameShellDrawerId) => {
    setHelpOpen(false)
    getAudioDirector().emit("ui:click")
    setActiveDrawer(id)
  }, [])
  const toggleDrawer = useCallback((id: GameShellDrawerId) => {
    setHelpOpen(false)
    getAudioDirector().emit("ui:click")
    setActiveDrawer((current) => (current === id ? null : id))
  }, [])
  const toggleStage = useCallback(() => setStageCollapsed((value) => !value), [])
  const openHelp = useCallback(() => {
    setActiveDrawer(null)
    setHelpOpen(true)
  }, [])
  const closeHelp = useCallback(() => setHelpOpen(false), [])
  const openDialogue = useCallback(() => {
    setActiveDrawer(null)
    setHelpOpen(false)
    setDialogueOpen(true)
  }, [setDialogueOpen])
  const closeDialogue = useCallback(() => setDialogueOpen(false), [setDialogueOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (dialogueOpen) {
        closeDialogue()
        return
      }
      if (activeDrawer) {
        closeDrawer()
        return
      }
      if (helpOpen) closeHelp()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [activeDrawer, closeDialogue, closeDrawer, closeHelp, dialogueOpen, helpOpen])

  const context = useMemo<GameShellContextValue>(
    () => ({
      activeDrawer,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      stageCollapsed,
      toggleStage,
      helpOpen,
      openHelp,
      closeHelp,
      dialogueOpen,
      openDialogue,
      closeDialogue,
    }),
    [
      activeDrawer,
      closeDialogue,
      closeDrawer,
      closeHelp,
      dialogueOpen,
      helpOpen,
      openDialogue,
      openDrawer,
      openHelp,
      stageCollapsed,
      toggleDrawer,
      toggleStage,
    ],
  )

  const drawerContent = activeDrawer ? drawers?.[activeDrawer] : null
  const defaultHeader = headerModel ?? {
    heroName: "Hero",
    place: "Unknown",
    hp: "HP",
    gold: "Gold",
  }
  const partyHp = Number.parseInt(defaultHeader.hp, 10)
  const partyMax = Number.parseInt(defaultHeader.hp.split("/")[1] ?? "", 10)

  return (
    <GameShellContext.Provider value={context}>
      <div
        ref={rootRef}
        className={className ? `${styles.shell} eldoria-theme ${className}` : `${styles.shell} eldoria-theme`}
        data-testid="game-shell"
        data-stage={stageCollapsed ? "collapsed" : "expanded"}
        data-keyboard="closed"
        data-layout="stack"
        data-combat={inCombat ? "true" : "false"}
        data-dialogue={dialogueOpen ? "true" : "false"}
        data-drawer={activeDrawer ?? ""}
        data-eldoria-theme=""
      >
        <header className={styles.header} data-shell-region="header">
          <div className={styles.headerSlot}>
            {header ?? <GameShellHeader {...defaultHeader} />}
          </div>
          {help ? (
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Help"
              aria-expanded={helpOpen}
              onClick={() => (helpOpen ? closeHelp() : openHelp())}
            >
              <CircleHelp size={20} aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.headerSettings}`}
            aria-label="Settings"
            aria-expanded={activeDrawer === "settings"}
            onClick={() => toggleDrawer("settings")}
          >
            <Settings size={20} aria-hidden />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Open drawers"
            aria-expanded={activeDrawer !== null}
            onClick={() => toggleDrawer(activeDrawer ?? "map")}
          >
            <Menu size={20} aria-hidden />
          </button>
        </header>

        <section className={styles.stage} data-shell-region="stage" aria-label="Scene stage">
          <div className={styles.stageBody}>{stage}</div>
          <div className={styles.partyDock}>
            <PartyRail
              members={
                partyMembers && partyMembers.length > 0
                  ? partyMembers
                  : [
                      {
                        id: "hero",
                        name: defaultHeader.heroName,
                        portraitSrc: defaultHeader.heroSrc,
                        hp: Number.isFinite(partyHp) ? partyHp : 0,
                        maxHp: Number.isFinite(partyMax) && partyMax > 0 ? partyMax : Math.max(partyHp || 1, 1),
                        leader: true,
                      },
                    ]
              }
            />
          </div>
          <button
            type="button"
            className={styles.stageToggle}
            aria-expanded={!stageCollapsed}
            onClick={toggleStage}
          >
            {stageCollapsed ? "Show scene" : "Hide scene"}
          </button>
        </section>

        <section className={styles.story} data-shell-region="story" aria-label="Story">
          {story}
        </section>

        <section className={styles.composer} data-shell-region="composer" aria-label="Composer">
          {composer}
        </section>

        <nav className={styles.nav} data-shell-region="nav" aria-label="Play">
          {nav ?? <GameShellNav activeDrawer={activeDrawer} onOpen={toggleDrawer} />}
        </nav>

        {helpOpen && help ? (
          <div
            className={styles.helpOverlay}
            data-shell-overlay="help"
            role="dialog"
            aria-label="Help"
          >
            {help}
          </div>
        ) : null}

        {activeDrawer && drawerContent ? (
          <>
            <button
              type="button"
              className={styles.drawerScrim}
              aria-label="Close drawer"
              onClick={closeDrawer}
            />
            <aside
              className={styles.drawer}
              data-shell-overlay="drawer"
              data-drawer={activeDrawer}
              data-testid={activeDrawer === "settings" ? "settings-drawer" : `${activeDrawer}-drawer`}
              role="dialog"
              aria-modal="true"
              aria-labelledby={drawerTitleId}
            >
              <div className={styles.drawerHeader}>
                <h2 id={drawerTitleId} className={styles.drawerTitle}>
                  {DRAWER_LABEL[activeDrawer]}
                </h2>
                <button
                  type="button"
                  className={styles.drawerClose}
                  aria-label="Close drawer"
                  onClick={closeDrawer}
                >
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className={styles.drawerBody}>{drawerContent}</div>
            </aside>
          </>
        ) : null}

        {dialogueOpen && dialogue ? (
          <div
            className={styles.dialogue}
            data-shell-overlay="dialogue"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogueTitleId}
          >
            <div className={styles.dialoguePanel}>
              <div className={styles.drawerHeader}>
                <h2 id={dialogueTitleId} className={styles.drawerTitle}>
                  Conversation
                </h2>
                <button
                  type="button"
                  className={styles.dialogueClose}
                  aria-label="Close conversation"
                  onClick={closeDialogue}
                >
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className={styles.dialogueBody}>{dialogue}</div>
            </div>
          </div>
        ) : null}
      </div>
    </GameShellContext.Provider>
  )
}

export { GAME_SHELL_DRAWERS }
export type { GameShellDrawerId, GameShellHeaderModel, GameShellPartyMember, GameShellSlots }
