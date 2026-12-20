"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { ActionResult } from "@/lib/game/explore/action-types"
import { makeHotspotPlayerAction, submitExplorePlayerAction } from "@/lib/game/explore/action-client"
import type { ConditionContext } from "@/lib/game/explore/conditions"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import {
  applyExploreActionEconomy,
  emptyExploreInventory,
  stacksForRequest,
} from "@/lib/game/explore/inventory-client"
import { lootLinesFromHotspot } from "@/lib/game/explore/loot"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { ExploreHotspot, ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import type { LootPopupLine } from "@/components/explore/loot/explore-loot-popup"

export type ShopUiState = {
  shopId: string
  hotspot: ExploreHotspot
  mode: "buy" | "sell"
} | null

type EconomyState = {
  inventory: ReturnType<typeof emptyExploreInventory>
  takenLoot: string[]
  shops: Record<string, unknown>
}

export function useExploreEconomyActions(args: {
  scene: ExploreScene
  sessionId: string
  condition: ConditionContext
  avatar: { x: number; y: number }
  clientTurn: number
  initialTakenLoot?: string[]
  initialShops?: Record<string, unknown>
  initialGold?: number
  onClientTurnBump: () => void
  onActionResult?: (result: ActionResult) => void
}) {
  const [economy, setEconomy] = useState<EconomyState>({
    inventory: emptyExploreInventory(args.initialGold),
    takenLoot: args.initialTakenLoot ?? [],
    shops: args.initialShops ?? {},
  })
  const economyRef = useRef(economy)
  useEffect(() => {
    economyRef.current = economy
  }, [economy])

  const [shopUi, setShopUi] = useState<ShopUiState>(null)
  const [lootToast, setLootToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const actionInFlight = useRef(false)

  const applyResult = useCallback(
    (result: ActionResult) => {
      setEconomy((prev) => {
        const merged = applyExploreActionEconomy(
          prev.inventory,
          prev.takenLoot,
          prev.shops,
          result,
        )
        return {
          inventory: merged.inventory,
          takenLoot: merged.takenLoot,
          shops: merged.shops,
        }
      })
      if (!result.refused && result.narrationHint) {
        if (result.narrationHint.includes("satchel") || result.narrationHint.includes("yours")) {
          setLootToast(result.narrationHint)
          window.setTimeout(() => setLootToast(null), 3200)
        }
      }
      args.onActionResult?.(result)
    },
    [args],
  )

  const submitAction = useCallback(
    async (
      hotspot: ExploreHotspot,
      verb: PlayerAction["verb"],
      extra?: Partial<{ itemId: string; confirmQuestSell: boolean }>,
    ): Promise<ActionResult | undefined> => {
      if (actionInFlight.current) return
      actionInFlight.current = true
      setBusy(true)
      const snap = economyRef.current
      const actionId = crypto.randomUUID()
      const action = makeHotspotPlayerAction({
        sessionId: args.sessionId,
        source: "radial",
        verb,
        hotspotId: hotspot.id,
        kind: hotspotTargetKind(hotspot),
        clientTurn: args.clientTurn,
        actionId,
      })
      if (extra?.itemId) action.itemId = extra.itemId

      try {
        const result = await submitExplorePlayerAction({
          action,
          locationId: args.scene.locationId,
          exploreState: {
            takenLoot: snap.takenLoot,
            pos: { [args.scene.locationId]: args.avatar },
            shops: snap.shops,
          },
          economyState: {
            goldGp: snap.inventory.goldGp,
            stacks: stacksForRequest(snap.inventory.stacks),
            confirmQuestSell: extra?.confirmQuestSell,
          },
          conditionContext: {
            time: args.condition.time,
            allowMature: args.condition.allowMature,
            questFlags: args.condition.questFlags,
          },
        })
        applyResult(result)
        if (!result.refused) args.onClientTurnBump()
        return result
      } finally {
        actionInFlight.current = false
        setBusy(false)
      }
    },
    [applyResult, args],
  )

  const onRadialVerb = useCallback(
    async (hotspot: ExploreHotspot, verb: RadialActionVerb) => {
      if (verb === "buy") {
        const shopId = hotspot.refId
        if (!shopId) return
        setShopUi({ shopId, hotspot, mode: "buy" })
        return
      }
      return submitAction(hotspot, verb)
    },
    [submitAction],
  )

  const onShopBuy = useCallback(
    (contentItemId: string) => {
      if (!shopUi) return
      void submitAction(shopUi.hotspot, "buy", { itemId: contentItemId }).then((result) => {
        if (result && !result.refused) setShopUi(null)
        if (result?.refused?.reason) setLootToast(result.refused.reason)
      })
    },
    [shopUi, submitAction],
  )

  const onShopSell = useCallback(
    (contentItemId: string) => {
      if (!shopUi) return
      void submitAction(shopUi.hotspot, "sell", { itemId: contentItemId }).then((result) => {
        if (result && !result.refused) setShopUi(null)
      })
    },
    [shopUi, submitAction],
  )

  const pendingLootLines = useCallback((hotspot: ExploreHotspot): LootPopupLine[] => {
    return lootLinesFromHotspot(hotspot).map((l) => ({ itemId: l.itemId, qty: l.qty }))
  }, [])

  return {
    inventory: economy.inventory,
    takenLoot: economy.takenLoot,
    shopStates: economy.shops,
    shopUi,
    setShopUi,
    lootToast,
    busy,
    onRadialVerb,
    onShopBuy,
    onShopSell,
    submitAction,
    pendingLootLines,
  }
}