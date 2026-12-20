import type { ActionResult, ExploreActionRequest, EngineEffect } from "@/lib/game/explore/action-types"
import { exploreEconomyResolverStub } from "@/lib/game/explore/e5-resolver-stub"
import { evaluateCondition } from "@/lib/game/explore/conditions"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import type { ExploreScene } from "@/lib/game/explore/schema"

const idempotentResults = new Map<string, ActionResult>()

export function clearExploreActionIdempotencyCache(): void {
  idempotentResults.clear()
}

export function resolveExplorePlayerAction(req: ExploreActionRequest, scene: ExploreScene): ActionResult {
  const cached = idempotentResults.get(req.action.id)
  if (cached) return cached

  const validation = validateExplorePlayerAction(req, scene)
  if (!validation.ok) {
    return {
      actionId: req.action.id,
      applied: [],
      narrationHint: "",
      refused: { reason: validation.reason },
    }
  }

  const { hotspot, scene: validScene, ctx } = validation
  const action = req.action
  const effects: EngineEffect[] = []
  let narrationHint = ""
  let refused: { reason: string } | undefined
  let rollPending: ActionResult["rollPending"]

  const locationId = validScene.locationId

  switch (action.verb) {
    case "inspect": {
      narrationHint = hotspot.inspectText ?? `You take a closer look at ${hotspot.label}.`
      break
    }
    case "talk": {
      narrationHint = `You approach ${hotspot.label} to speak.`
      break
    }
    case "pick_up": {
      const loot = hotspot.loot?.[0]
      if (!loot) {
        refused = { reason: "There is nothing to pick up." }
        break
      }
      effects.push(
        ...exploreEconomyResolverStub.resolvePickUp({
          locationId,
          hotspotId: hotspot.id,
          itemId: loot.itemId,
          qty: loot.qty,
        }),
      )
      narrationHint = `You pick up ${hotspot.label}.`
      break
    }
    case "open": {
      const loot = hotspot.loot ?? []
      if (!loot.length) {
        narrationHint = `You open ${hotspot.label}. It is empty.`
        effects.push({ type: "mark_loot_taken", hotspotId: hotspot.id })
        break
      }
      effects.push(
        ...exploreEconomyResolverStub.resolveOpenContainer({
          locationId,
          hotspotId: hotspot.id,
          loot,
        }),
      )
      narrationHint = `You open ${hotspot.label} and take what you can carry.`
      break
    }
    case "go_through": {
      const exit = validScene.exits.find((e) => e.hotspotId === hotspot.id)
      if (!exit) {
        refused = { reason: "You cannot go that way." }
        break
      }
      if (exit.hidden) {
        const flag = exit.revealFlag
        if (flag && !ctx.questFlags[flag]) {
          refused = { reason: "Not yet. Something still bars the way." }
          break
        }
      }
      if (exit.lockedUntil && !ctx.questFlags[exit.lockedUntil]) {
        refused = { reason: "Not yet. Something still bars the way." }
        break
      }
      effects.push({ type: "travel", locationId: exit.to })
      narrationHint = `You head toward ${exit.label}.`
      break
    }
    case "steal":
    case "pick_lock":
    case "attack": {
      rollPending = { check: "Sleight of Hand", dc: action.verb === "attack" ? 14 : 12 }
      narrationHint = `You attempt ${action.verb.replace("_", " ")} on ${hotspot.label}.`
      break
    }
    case "buy": {
      const buy = exploreEconomyResolverStub.resolveBuy({
        locationId,
        hotspotId: hotspot.id,
        shopId: hotspot.refId,
      })
      if (buy.refused) {
        refused = { reason: buy.refused }
      } else {
        effects.push(...buy.effects)
        narrationHint = `You browse ${hotspot.label}.`
      }
      break
    }
    case "flirt":
    case "give_gift":
    case "use_item":
    case "cast": {
      narrationHint = `You ready ${action.verb.replace("_", " ")} with ${hotspot.label}.`
      break
    }
    default:
      refused = { reason: "That action is not ready yet." }
  }

  if (hotspot.lockedWhen && evaluateCondition(hotspot.lockedWhen, ctx) && !refused) {
    refused = { reason: hotspot.lockedWhen.reason }
  }

  const result: ActionResult = {
    actionId: action.id,
    applied: refused ? [] : effects,
    narrationHint: refused ? "" : narrationHint,
    refused,
    rollPending: refused ? undefined : rollPending,
  }

  idempotentResults.set(action.id, result)
  return result
}