"use client"

import { useEffect } from "react"
import { MobileDrawerContent } from "@/components/game/mobile-drawer-content"
import { lookupItem } from "@/lib/content/items"
import { devThreadFixturePlayer } from "@/lib/game/dev-thread-fixture"
import { SLICE_MAIN_QUEST_ID } from "@/lib/game/content/quests"
import { createEmptyStoryMemory, type StoryMemoryNpc } from "@/lib/game/story-memory"
import type { InventoryItem } from "@/lib/types"

const TABS = ["inventory", "party", "quests", "powers"] as const
export type LibraryDrawerPreviewTab = (typeof TABS)[number]

function npc(partial: Pick<StoryMemoryNpc, "id" | "name" | "affection" | "voice" | "want">): StoryMemoryNpc {
  return {
    ...partial,
    role: "Local",
    secret: "",
    gender: "woman",
    romanceable: false,
    disposition: "steady",
    lastSeen: "Rivervale",
  }
}

function bagItem(id: string, catalogId: string): InventoryItem {
  const item = lookupItem(catalogId)
  return {
    id,
    player_id: "fixture-player",
    item_name: item?.name ?? catalogId,
    item_type: item?.itemType ?? "gear",
    description: item?.sensory ?? "",
    quantity: 1,
    damage: null,
    armor_bonus: 0,
    is_equipped: false,
    value_gp: 0,
    weight_lb: 0,
    slot: null,
    rarity: null,
    damage_type: null,
    properties: null,
    created_at: "2026-12-14T00:00:00.000Z",
  }
}

export function LibraryDrawerPreview({ tab }: { tab: LibraryDrawerPreviewTab }) {
  const player = devThreadFixturePlayer()
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.npcs = [
    npc({
      id: "eldan_miller",
      name: "Eldan Millwright",
      affection: 3,
      voice: "gruff, flour-dusted, quick hands",
      want: "Keep the wheel turning.",
    }),
    npc({
      id: "kael_rivervale",
      name: "Kael",
      affection: 6,
      voice: "dry, careful",
      want: "Keep the bridge honest.",
    }),
  ]
  memory.activeQuestId = SLICE_MAIN_QUEST_ID
  Object.assign(memory, {
    trackedQuestId: SLICE_MAIN_QUEST_ID,
    questProgress: [
      {
        questId: SLICE_MAIN_QUEST_ID,
        status: "active",
        currentStepIds: ["ask_gran"],
        doneStepIds: ["meet_kael"],
        branchChoices: {},
        updatedTurn: 2,
      },
    ],
  })
  memory.knownPowerIds = ["rivervale_bridge_light", "rivervale_ferry_silence"]
  memory.heldItemIds = ["lantern_bullseye", "potion_of_healing"]

  const drawerTab = tab === "powers" ? "tools" : tab === "quests" ? "story" : tab

  useEffect(() => {
    const target = tab === "powers" ? "library-powers" : tab === "quests" ? "library-quests" : null
    if (!target) return
    document.getElementById(target)?.scrollIntoView({ block: "start" })
  }, [tab])

  return (
    <div className="mx-auto h-[100dvh] w-[390px] max-w-full overflow-hidden border border-border bg-background">
      <MobileDrawerContent
        mobileDrawerTab={drawerTab}
        setMobileDrawerTab={() => {}}
        storyMemory={memory}
        recap={{ where: "Lantern Bridge", unfinished: "The toll slate", company: "Mira" }}
        currentPlayer={player}
        inventory={[bagItem("bag-lantern", "lantern_bullseye"), bagItem("bag-potion", "potion_of_healing")]}
        allPlayers={[player]}
        playerSpells={[]}
        isWaitingForRoll={false}
        setRightPanelContent={() => {}}
        setMobileDrawerOpen={() => {}}
        effectiveAC={12}
        sessionId="fixture-thread"
        milestones={[]}
        heroCard={{
          heroName: "Mira Vale",
          race: "Human",
          className: "Bard",
          level: 1,
          campaignTitle: "The Sunken Court",
          realmTitle: "Rivervale",
          turnsPlayed: 2,
          companionCount: 0,
          badgeTitle: null,
          footerUrl: "eldoria.app",
        }}
        onSpeakCompanion={() => {}}
        onToggleEquip={() => {}}
      />
    </div>
  )
}
