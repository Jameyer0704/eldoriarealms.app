import { describe, expect, it } from "vitest"
import { createInteractRegistry } from "@/lib/world2d/player/interact-registry"
import { createWorld2dGameplayHooks } from "@/lib/world2d/player/hooks"

describe("world2d interact registry", () => {
  it("returns the nearest Talk/Open/Use prompt and fires registered handlers", () => {
    const registry = createInteractRegistry()
    registry.register({ id: "npc-1", kind: "talk", prompt: "Talk", x: 40, y: 40 })
    registry.register({ id: "door-1", kind: "open", prompt: "Open", x: 200, y: 40 })
    registry.register({ id: "chest-1", kind: "use", prompt: "Use", x: 44, y: 42 })

    expect(registry.nearest({ x: 42, y: 40 })?.id).toBe("npc-1")
    expect(registry.nearest({ x: 44, y: 42 })?.id).toBe("chest-1")
    expect(registry.promptFor({ x: 40, y: 40 })).toBe("Talk")
    expect(registry.promptFor({ x: 200, y: 40 })).toBe("Open")

    const talked: string[] = []
    registry.on("talk", (target) => talked.push(target.id))
    expect(registry.trigger({ x: 40, y: 40 })?.prompt).toBe("Talk")
    expect(talked).toEqual(["npc-1"])
  })

  it("exposes empty Codex item, save, and combat hooks", () => {
    const hooks = createWorld2dGameplayHooks()
    expect(hooks.items).toEqual({})
    expect(hooks.save).toEqual({})
    expect(hooks.combat).toEqual({})
  })
})
