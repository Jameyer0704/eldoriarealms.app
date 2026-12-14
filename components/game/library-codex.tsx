"use client"

import { useEffect, useRef, useState } from "react"
import { lookupNpc } from "@/lib/content/npcs"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { bondWordForAffection, type StoryMemory } from "@/lib/game/story-memory"
import { cn } from "@/lib/utils"

export function LibraryCodex({ memory }: { memory: StoryMemory | null }) {
  if (!memory) return null

  const npcIds = new Set<string>()
  for (const npc of memory.npcs) {
    if (lookupNpc(npc.id) || npcDefinitionById(npc.id)) npcIds.add(npc.id)
  }

  if (npcIds.size === 0) {
    return (
      <p className="text-sm text-muted-foreground break-words">No catalog bonds in memory yet.</p>
    )
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-foreground">Codex</h3>
      {[...npcIds].map((id) => {
        const row = lookupNpc(id) ?? (npcDefinitionById(id) ? memory.npcs.find((n) => n.id === id) : undefined)
        const memNpc = memory.npcs.find((n) => n.id === id)
        if (!memNpc) return null
        const catalog = lookupNpc(id)
        const name = catalog?.name ?? memNpc.name
        const voice = catalog?.voice ?? memNpc.voice
        return (
          <BondRow key={id} name={name} voice={voice} affection={memNpc.affection} />
        )
      })}
    </div>
  )
}

function BondRow({
  name,
  voice,
  affection,
}: {
  name: string
  voice: string
  affection: number
}) {
  const word = bondWordForAffection(affection)
  const prevWord = useRef(word)
  const [swap, setSwap] = useState(false)

  useEffect(() => {
    if (prevWord.current !== word) {
      setSwap(true)
      prevWord.current = word
    }
  }, [word])

  return (
    <div className="min-h-11 flex flex-col justify-center gap-0.5 border border-border rounded-md px-3 py-2">
      <div className="text-base font-medium text-foreground break-words">{name}</div>
      <div className="text-sm text-muted-foreground break-words">{voice}</div>
      <span
        className={cn("text-sm text-primary", swap && "bond-swap")}
        onAnimationEnd={() => setSwap(false)}
      >
        {word}
      </span>
    </div>
  )
}