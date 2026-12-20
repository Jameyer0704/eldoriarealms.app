"use client"

import { useRef, useState } from "react"
import type { InventoryItem } from "@/lib/types"
import type { BattleBeat, Place } from "@/lib/game/world-view"
import { TravelGuide } from "@/components/game/world-scene"
import { BoardSceneBand } from "./board-scene-band"
import { BoardBossBand } from "./board-boss-band"
import { BOARD_MOCK_BOSS, BOARD_MOCK_BOSS_HP } from "./board-mocks"
import { bossById } from "@/lib/game/bosses"
import styles from "./board-shell.module.css"
import { cn } from "@/lib/utils"

export interface BoardLivingSceneProps {
  place: Place
  location: string
  timeOfDay?: string
  hero: string
  look?: string
  ancestry?: string
  companion?: string
  together?: boolean
  item?: string
  beat: string
  battle?: {
    enemy: string
    boss: boolean
    hp: number
    maxHp: number
    event: BattleBeat
  }
  inventory?: readonly InventoryItem[]
  travel?: (location: string) => void
  blocked?: boolean
  actionsDisabled?: boolean
  onBossStance?: (stance: string) => void
}

export function BoardLivingScene({
  location,
  timeOfDay,
  hero,
  look,
  ancestry,
  companion,
  battle,
  inventory,
  travel,
  blocked,
  actionsDisabled,
  onBossStance,
}: BoardLivingSceneProps) {
  const [folded, setFolded] = useState(false)
  const chart = useRef<HTMLDialogElement>(null)
  const [chartOpen, setChartOpen] = useState(false)

  const bossDef =
    battle?.boss === true
      ? bossById("boss-harbor-bailiff-vane") ?? BOARD_MOCK_BOSS
      : null

  return (
    <section
      className={cn(styles.livingScene)}
      data-folded={folded}
      aria-label="Living scene"
      data-testid="board-living-scene"
    >
      {!folded ? (
        <>
          <BoardSceneBand
            locationLabel={location}
            timeOfDay={timeOfDay}
            companionName={companion}
          />
          {bossDef ? (
            <BoardBossBand
              boss={bossDef}
              disabled={actionsDisabled}
              hpCurrent={battle?.hp ?? BOARD_MOCK_BOSS_HP}
              onStance={
                onBossStance
                  ? (stance) => onBossStance(stance)
                  : undefined
              }
            />
          ) : null}
        </>
      ) : null}
      <button
        type="button"
        className="min-h-11 min-w-11 px-3 text-sm text-primary"
        aria-expanded={!folded}
        onClick={() => setFolded(!folded)}
      >
        {folded ? "Show scene" : "Hide scene"}
      </button>
      {travel ? (
        <>
          <button
            type="button"
            className="min-h-11 min-w-11 px-3 text-sm"
            aria-haspopup="dialog"
            onClick={() => {
              setChartOpen(true)
              chart.current?.showModal()
              chart.current?.scrollTo(0, 0)
            }}
          >
            Map
          </button>
          <dialog
            ref={chart}
            onClose={() => setChartOpen(false)}
            aria-label="Eldoria travel map"
            className="max-h-[88dvh] w-[min(100vw-2rem,28rem)] rounded-2xl border border-border bg-card p-4"
          >
            <h2 className="font-display text-lg text-primary">Where to next?</h2>
            {chartOpen ? (
              <TravelGuide
                hero={hero}
                location={location}
                look={look}
                ancestry={ancestry}
                inventory={inventory}
                blocked={blocked}
                onClose={() => chart.current?.close()}
                travel={(name) => {
                  chart.current?.close()
                  travel(name)
                }}
              />
            ) : null}
            <button
              type="button"
              className="mt-4 min-h-11 w-full rounded-xl border border-border"
              onClick={() => chart.current?.close()}
            >
              Back to story
            </button>
          </dialog>
        </>
      ) : null}
    </section>
  )
}