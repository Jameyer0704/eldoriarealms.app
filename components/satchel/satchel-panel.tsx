"use client"

import { EmptySatchel } from "./empty-satchel"
import { ItemTile } from "./item-tile"
import type { LocationId } from "@/lib/game/locations"
import { applyGiftToNpc, planGift } from "@/lib/game/gift-flow"
import type { RomanceStage } from "@/lib/game/bonds/types"
import {
  applyStoryItemUse,
  questBadgeLine,
  readStoryItemId,
  rowsWithStoryItems,
  storyItemFromRow,
} from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"
import { useMemo, useState } from "react"
import { GiftPicker } from "./gift-picker"
import { ItemDetailSheet } from "./item-detail-sheet"
import { SatchelSheet } from "./satchel-sheet"
import styles from "./satchel.module.css"

export function SatchelPanel({
  items,
  locationId,
  memory,
  bondStages,
  disabled,
  arriveItemIds,
  onUse,
  onGive,
  onUseResult,
  onGiftReaction,
  onWanderOut,
}: {
  items: readonly InventoryItem[]
  locationId?: LocationId
  memory?: Record<string, unknown> | null
  bondStages?: Record<string, RomanceStage>
  disabled?: boolean
  /** Item row ids that should play the pickup pop animation once */
  arriveItemIds?: readonly string[]
  onUse?: (storyItemId: string) => Promise<void>
  onGive?: (storyItemId: string, npcId: string) => Promise<void>
  onUseResult?: (message: string) => void
  onGiftReaction?: (text: string) => void
  /** Empty-state CTA: closes Satchel and returns to scene */
  onWanderOut?: () => void
}) {
  const storyRows = useMemo(() => rowsWithStoryItems(items), [items])
  const arriveSet = useMemo(() => new Set(arriveItemIds ?? []), [arriveItemIds])
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [giftItemId, setGiftItemId] = useState<string | null>(null)
  const [giftTarget, setGiftTarget] = useState<string | undefined>()

  const giftPlan =
    giftItemId && locationId
      ? planGift({ itemId: giftItemId, locationId, memory, bondStages })
      : null

  const giftOpen = Boolean(giftPlan && !("error" in giftPlan))
  const selectedStory = selected ? storyItemFromRow(selected) : undefined

  if (!storyRows.length) {
    return <EmptySatchel onWanderOut={onWanderOut} />
  }

  const closeDetail = () => setSelected(null)

  const openGive = () => {
    if (!selected) return
    const story = storyItemFromRow(selected)
    if (!story?.giftable || !locationId) return
    setGiftItemId(story.id)
    setGiftTarget(undefined)
  }

  const detailProps = {
    onGive: selectedStory?.giftable && locationId ? openGive : undefined,
    onUse: selected
      ? onUse && readStoryItemId(selected)
        ? async () => {
            await onUse(readStoryItemId(selected)!)
            setSelected(null)
          }
        : () => {
            const result = applyStoryItemUse(selected)
            if (result.usedUpMessage) onUseResult?.(result.usedUpMessage)
            if (result.row === null) setSelected(null)
          }
      : undefined,
    onInspect: selected ? () => setSelected(selected) : undefined,
  }

  return (
    <section className={styles.panel} aria-label="Satchel">
      <div className={`${styles.layout} ${selected ? styles.layoutWithDetail : ""}`}>
        <div className={styles.layoutMain}>
          <div className={styles.heading}>
            <h3>Satchel</h3>
          </div>
          <div className={styles.grid}>
            {storyRows.map((row) => {
              const story = storyItemFromRow(row)
              if (!story) return null
              return (
                <ItemTile
                  key={row.id}
                  row={row}
                  story={story}
                  disabled={disabled}
                  arriving={arriveSet.has(row.id)}
                  questRibbon={questBadgeLine(story)}
                  onSelect={() => setSelected(row)}
                />
              )
            })}
          </div>
        </div>
        {selected && selectedStory && (
          <aside className={styles.detailRail}>
            <ItemDetailSheet row={selected} rail {...detailProps} />
          </aside>
        )}
      </div>

      <SatchelSheet
        open={Boolean(selected && selectedStory)}
        title={selectedStory?.name ?? "Item"}
        onClose={closeDetail}
        showHeading={false}
      >
        {selected && selectedStory && <ItemDetailSheet row={selected} {...detailProps} />}
      </SatchelSheet>

      <SatchelSheet
        open={giftOpen}
        title={giftPlan && !("error" in giftPlan) ? giftPlan.pickerTitle : "Give gift"}
        onClose={() => {
          setGiftItemId(null)
          setGiftTarget(undefined)
        }}
        layer="upper"
      >
        {giftPlan && !("error" in giftPlan) && (
          <GiftPicker
            embedded
            title={giftPlan.pickerTitle}
            recipients={giftPlan.recipients}
            emptyMessage={giftPlan.emptyMessage}
            selectedId={giftTarget}
            onPick={setGiftTarget}
            onConfirm={() => {
              if (!giftTarget || !giftItemId) return
              if (onGive) {
                void (async () => {
                  await onGive(giftItemId, giftTarget)
                  setGiftItemId(null)
                  setGiftTarget(undefined)
                  setSelected(null)
                })()
                return
              }
              const result = applyGiftToNpc({
                itemId: giftItemId,
                npcId: giftTarget,
                memory: memory ?? null,
                bond: {
                  npcId: giftTarget,
                  meters: { affinity: 3, trust: 2, tension: 1 },
                  stage: bondStages?.[giftTarget] ?? "friend",
                  romanceable: true,
                  giftsReceived: [],
                  affinityFromGifts: 0,
                },
              })
              if (result.reactionText) onGiftReaction?.(result.reactionText)
              setGiftItemId(null)
              setGiftTarget(undefined)
            }}
          />
        )}
      </SatchelSheet>
    </section>
  )
}