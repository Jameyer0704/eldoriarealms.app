"use client"

import { useRef, useState } from "react"
import { Swords } from "lucide-react"
import { takeExploreCombatTurn } from "@/app/actions/explore-state-actions"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatGoldLabel } from "@/lib/game/gold-label"
import { bossById } from "@/lib/game/bosses/catalog"
import { scaleEnemyAc, type DifficultyMode } from "@/lib/game/difficulty"
import { enemyTemplate } from "@/lib/game/explore/combat-encounters"
import { activeEncounter } from "@/lib/game/explore/combat-memory"
import {
  ENCOUNTER_REWARDS,
  encounterFlag,
  encounterLocation,
} from "@/lib/game/explore/combat-rewards"
import type { CombatActionResult } from "@/lib/game/explore/combat-types"
import { questFlagsFromMemory } from "@/lib/game/explore/conditions"
import type { ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import { xpForAward } from "@/lib/game/progression"
import { ExploreCombatOverlay } from "./explore-combat-overlay"
import styles from "./combat.module.css"

type Props = {
  sessionId: string
  playerId: string
  memory: unknown
  scene: ExploreScene
  level: number
  difficulty: DifficultyMode
  disabled: boolean
  requested: boolean
  onDismiss: () => void
  onRefresh: () => Promise<void>
}

export function ExploreEncounter({
  sessionId,
  playerId,
  scene,
  memory,
  level,
  difficulty,
  disabled,
  requested,
  onDismiss,
  onRefresh,
}: Props) {
  const [preview, setPreview] = useState(false)
  const [result, setResult] = useState<CombatActionResult>()
  const [dismissed, setDismissed] = useState<string>()
  const [cleared, setCleared] = useState(false)
  const [busy, setBusy] = useState(false)
  const [outOfSync, setOutOfSync] = useState(false)
  const [error, setError] = useState("")
  const submitting = useRef(false)
  const saved = activeEncounter(memory)
  const resume = saved?.ownerPlayerId === playerId && saved.encounterId !== dismissed ? saved : null
  const combat = result?.combat ?? resume
  const location = encounterLocation(scene.locationId)
  const flag = encounterFlag(scene)
  const boss = scene.combat?.bossId ? bossById(scene.combat.bossId) : undefined
  const foe = boss ?? enemyTemplate(scene.combat?.enemySpawns?.[0]?.enemyId ?? "")
  if (!location || !flag || !foe || !scene.combat?.enabled) return null
  if (cleared || (!result && questFlagsFromMemory(memory)[flag])) return null
  if (saved && saved.ownerPlayerId !== playerId) return null

  const reward = ENCOUNTER_REWARDS[location]
  const xp = xpForAward(level, reward.xp, difficulty)
  const active = combat?.status === "active"
  const blocked = disabled || busy || outOfSync
  async function submit(action?: PlayerAction) {
    if (submitting.current || blocked) return
    submitting.current = true
    setBusy(true)
    setError("")
    try {
      const next = await takeExploreCombatTurn(
        sessionId,
        action && combat
          ? {
              kind: "act",
              encounterId: combat.encounterId,
              revision: combat.revision,
              action,
            }
          : { kind: "start" },
      )
      setResult(next)
      if (next.refused) setError(next.refused.reason)
    } catch {
      setOutOfSync(true)
      setError("Could not confirm that turn. Check your connection and reload the saved fight.")
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  async function reload() {
    setBusy(true)
    try {
      await onRefresh()
      setResult(undefined)
      setOutOfSync(false)
      setPreview(false)
      setError("")
      onDismiss()
    } catch {
      setError("Could not reload the saved fight. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  function dismiss() {
    if (active || busy) return
    if (combat) {
      setDismissed(combat.encounterId)
      setCleared(combat.status === "victory")
      void onRefresh()
    }
    setResult(undefined)
    setOutOfSync(false)
    setPreview(false)
    setError("")
    onDismiss()
  }

  return (
    <Dialog
      open={preview || requested || !!combat}
      onOpenChange={(open) => (open ? setPreview(true) : dismiss())}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2"
          disabled={blocked}
        >
          <Swords aria-hidden className="size-4" />
          Fight {foe.name}
        </button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={!combat && !busy}
        className="max-h-[90dvh] gap-3 overflow-y-auto p-4 sm:p-5"
      >
        <DialogTitle className="pr-6 font-serif text-xl">{foe.name}</DialogTitle>
        <DialogDescription>
          <span className="capitalize">{combat?.difficultyMode ?? difficulty}</span>
          {combat
            ? ` · Round ${combat.round}`
            : ` · ${"hpMax" in foe ? foe.hpMax : foe.maxHp} HP · AC ${scaleEnemyAc(difficulty, foe.ac)}`}
        </DialogDescription>
        {combat ? (
          <>
            <ExploreCombatOverlay
              combat={combat}
              walkable={scene.walkable}
              banner={result?.ui?.banner}
              hint={result?.narrationHint}
              rollResult={result?.roll}
              sessionId={sessionId}
              disabled={blocked}
              onPlayerAction={submit}
            />
            {!active && (
              <button type="button" className={styles.dockBtn} onClick={dismiss}>
                Return to story
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-sm">
              Win once to earn {xp > 0 && `${xp} XP, `}
              {formatGoldLabel(reward.gold)} and {boss ? "boss loot" : "a regional item"}.
            </p>
            <p className="text-sm text-muted-foreground">
              Starting saves your progress and closes the previous rewind. You can withdraw, but
              damage taken stays with you.
            </p>
            <button
              type="button"
              className={styles.dockBtn}
              disabled={blocked}
              onClick={() => void submit()}
            >
              Roll initiative
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {outOfSync && (
          <button type="button" className={styles.dockBtn} disabled={busy} onClick={reload}>
            Reload saved fight
          </button>
        )}
      </DialogContent>
    </Dialog>
  )
}
