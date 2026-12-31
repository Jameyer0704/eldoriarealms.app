"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { Vec3 } from "@/lib/world3d/types"
import type { Pathfinder } from "@/lib/world3d/actors/pathfinder"

export interface ActorWorldValue {
  pathfinder?: Pathfinder | null
  playerPosition?: Vec3 | null
  showNameplates?: boolean
}

const ActorWorldContext = createContext<ActorWorldValue>({})

export function ActorWorldProvider({
  value,
  children,
}: {
  value: ActorWorldValue
  children: ReactNode
}) {
  return <ActorWorldContext.Provider value={value}>{children}</ActorWorldContext.Provider>
}

export function useActorWorld(): ActorWorldValue {
  return useContext(ActorWorldContext)
}
