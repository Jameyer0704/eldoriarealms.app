export type NpcHandle = {
  update: (dt: number, player: { x: number; y: number }) => void
  nearest: (player: { x: number; y: number }, rangePx: number) => unknown
}

export type InteractHandle = {
  update: (player: { x: number; y: number }) => void
  trigger: () => void
}

export type AmbientHandle = {
  update: (dt: number, player: { x: number; y: number }) => void
  destroy: () => void
}

export type AudioHandle = {
  sfx: (name: string) => void
  setAmbient: (name: string, vol: number) => void
  mute: (muted: boolean) => void
}

export type OptionalWorld2dModules = {
  spawnNpcs?: (
    scene: unknown,
    map: unknown,
    objects: unknown,
  ) => NpcHandle
  createInteractions?: (
    scene: unknown,
    objects: unknown,
    handlers: Record<string, unknown>,
  ) => InteractHandle
  startAmbient?: (scene: unknown, map: unknown, objects: unknown) => AmbientHandle
  createAudio?: (scene: unknown) => AudioHandle
}

async function tryImport(loader: () => Promise<Record<string, unknown>>): Promise<Record<string, unknown> | null> {
  try {
    return await loader()
  } catch {
    return null
  }
}

/**
 * Parallel streams own npc/interact/ambient/audio. Optional imports keep this
 * compiling when those folders are absent.
 */
export async function loadOptionalWorld2dModules(): Promise<OptionalWorld2dModules> {
  const [npc, interact, ambient, audio] = await Promise.all([
    tryImport(
      () =>
        // @ts-expect-error optional parallel module may be absent
        import(/* turbopackOptional: true */ "../npc/index") as Promise<Record<string, unknown>>,
    ),
    tryImport(
      () =>
        // @ts-expect-error optional parallel module may be absent
        import(/* turbopackOptional: true */ "../interact/index") as Promise<Record<string, unknown>>,
    ),
    tryImport(
      () =>
        // @ts-expect-error optional parallel module may be absent
        import(/* turbopackOptional: true */ "../ambient/index") as Promise<Record<string, unknown>>,
    ),
    tryImport(
      () =>
        // @ts-expect-error optional parallel module may be absent
        import(/* turbopackOptional: true */ "../audio/index") as Promise<Record<string, unknown>>,
    ),
  ])

  const modules: OptionalWorld2dModules = {}
  if (npc && typeof npc.spawnNpcs === "function") {
    modules.spawnNpcs = npc.spawnNpcs as OptionalWorld2dModules["spawnNpcs"]
  }
  if (interact && typeof interact.createInteractions === "function") {
    modules.createInteractions = interact.createInteractions as OptionalWorld2dModules["createInteractions"]
  }
  if (ambient && typeof ambient.startAmbient === "function") {
    modules.startAmbient = ambient.startAmbient as OptionalWorld2dModules["startAmbient"]
  }
  if (audio && typeof audio.createAudio === "function") {
    modules.createAudio = audio.createAudio as OptionalWorld2dModules["createAudio"]
  }
  return modules
}
