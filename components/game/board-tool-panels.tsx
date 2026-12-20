"use client"

import { GrimoirePanel } from "@/components/grimoire/grimoire-panel"
import { SPELL_CATALOG } from "@/lib/game/magic"
import { ToolPanelBody, type ToolPanelBodyProps } from "./tool-panel-body"
import { BOARD_MOCK_GRIMOIRE } from "./board-mocks"

export type BoardToolPanelsProps = ToolPanelBodyProps & {
  useMockGrimoire?: boolean
  castDisabled?: boolean
}

export function BoardToolPanels({
  useMockGrimoire = true,
  castDisabled = false,
  ...toolProps
}: BoardToolPanelsProps) {
  const { content, onCastSpell, onClose } = toolProps

  if (content === "spellbook") {
    const mock = useMockGrimoire ? BOARD_MOCK_GRIMOIRE : null
    const spells =
      toolProps.playerSpells.length > 0
        ? toolProps.playerSpells
        : (mock?.knownSpellIds ?? [])

    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3"
        data-testid="board-grimoire-mount"
      >
        <GrimoirePanel
          knownSpellIds={spells}
          spellSlots={mock?.spellSlots ?? 0}
          threadPoints={mock?.threadPoints ?? 0}
          overchargeAvailable={mock?.overchargeAvailable ?? false}
          presentNpcIds={mock?.presentNpcIds ?? []}
          bondStages={mock?.bondStages ?? {}}
          onCast={
            !castDisabled && onCastSpell
              ? (spellId) => {
                  const def = SPELL_CATALOG.find((row) => row.id === spellId)
                  onCastSpell(def?.name ?? spellId)
                }
              : undefined
          }
        />
        <button
          type="button"
          className="mt-3 min-h-11 rounded-xl border border-border text-sm"
          onClick={onClose}
        >
          Close Grimoire
        </button>
      </div>
    )
  }

  return (
    <div data-testid="board-tool-delegate" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <ToolPanelBody {...toolProps} includeInventory />
    </div>
  )
}
