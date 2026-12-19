"use client"

import { useMemo, useState } from "react"
import { KIND_LABELS } from "@/lib/content/story-items"
import type { LocationId } from "@/lib/game/locations"
import { applyGiftToNpc, planGift } from "@/lib/game/gift-flow"
import type { RomanceStage } from "@/lib/game/bonds-stub"
import {
  applyStoryItemUse,
  questBadgeLine,
  rowsWithStoryItems,
  storyItemFromRow,
} from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"
import { GiftPicker } from "./gift-picker"
import { ItemDetailSheet } from "./item-detail-sheet"
import styles from "./satchel.module.css"

const EMPTY_COPY = "Your satchel is light. The harbor sells small wonders."

export function SatchelPanel({
  items,
  locationId,
  memory,
  bondStages,
  disabled,
  onUseResult,
  onGiftReaction,
}: {
  items: readonly InventoryItem[]
  locationId?: LocationId
  memory?: Record<string, unknown> | null
  bondStages?: Record<string, RomanceStage>
  disabled?: boolean
  onUseResult?: (message: string) => void
  onGiftReaction?: (text: string) => void
}) {
  const storyRows = useMemo(() => rowsWithStoryItems(items), [items])
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [giftItemId, setGiftItemId] = useState<string | null>(null)
  const [giftTarget, setGiftTarget] = useState<string | undefined>()

  const giftPlan =
    giftItemId && locationId
      ? planGift({ itemId: giftItemId, locationId, memory, bondStages })
      : null

  if (!storyRows.length) {
    return (
      <section className={styles.empty} aria-label="Satchel">
        <p>{EMPTY_COPY}</p>
      </section>
    )
  }

  return (
    <section className={styles.panel} aria-label="Satchel">
      <div className={styles.heading}>
        <h3>Satchel</h3>
      </div>
      <div className={styles.grid}>
        {storyRows.map((row) => {
          const story = storyItemFromRow(row)!
          const kindClass =
            story.kind === "gift"
              ? styles.kindGift
              : story.kind === "keepsake"
                ? styles.kindKeepsake
                : story.kind === "gear"
                  ? styles.kindGear
                  : story.kind === "consumable"
                    ? styles.kindConsumable
                    : styles.kindRelic
          return (
            <button
              key={row.id}
              type="button"
              className={styles.tile}
              disabled={disabled}
              onClick={() => setSelected(row)}
            >
              {row.quantity > 1 && <span className={styles.qty}>×{row.quantity}</span>}
              <span className={styles.icon} aria-hidden>
                ✦
              </span>
              <span className={styles.name}>{story.name}</span>
              <span className={`${styles.kind} ${kindClass}`}>{KIND_LABELS[story.kind]}</span>
              {questBadgeLine(story) && <span className={styles.ribbon}>{questBadgeLine(story)}</span>}
            </button>
          )
        })}
      </div>
      {selected && (
        <ItemDetailSheet
          row={selected}
          onGive={
            storyItemFromRow(selected)?.giftable && locationId
              ? () => {
                  const id = storyItemFromRow(selected)!.id
                  setGiftItemId(id)
                  setGiftTarget(undefined)
                }
              : undefined
          }
          onUse={() => {
            const result = applyStoryItemUse(selected)
            if (result.usedUpMessage) onUseResult?.(result.usedUpMessage)
          }}
          onInspect={() => setSelected(selected)}
        />
      )}
      {giftPlan && !("error" in giftPlan) && (
        <GiftPicker
          title={giftPlan.pickerTitle}
          recipients={giftPlan.recipients}
          emptyMessage={giftPlan.emptyMessage}
          selectedId={giftTarget}
          onPick={setGiftTarget}
          onConfirm={() => {
            if (!giftTarget || !giftItemId) return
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
    </section>
  )
}