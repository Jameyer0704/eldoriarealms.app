import { describe, expect, it } from "vitest"
import { createAudio } from "@/lib/world2d/audio"
import { startAmbient } from "@/lib/world2d/ambient"
import { createInteractions } from "@/lib/world2d/interact"
import { spawnNpcs } from "@/lib/world2d/npc"
import { loadOptionalWorld2dModules } from "@/lib/world2d/player/optional-modules"

describe("world2d npc, interact, ambient, and audio modules", () => {
  it("exports the contract entry points and loads them for the host", async () => {
    expect(typeof spawnNpcs).toBe("function")
    expect(typeof createInteractions).toBe("function")
    expect(typeof startAmbient).toBe("function")
    expect(typeof createAudio).toBe("function")
    const modules = await loadOptionalWorld2dModules()
    expect(typeof modules.spawnNpcs).toBe("function")
    expect(typeof modules.createInteractions).toBe("function")
    expect(typeof modules.startAmbient).toBe("function")
    expect(typeof modules.createAudio).toBe("function")
  })

  it("wanders NPCs, faces the player, and exposes a Talk prompt in range", async () => {
    const sprites: Array<{ x: number; y: number; facing: string }> = []
    const scene = {
      add: {
        sprite(x: number, y: number) {
          const sprite = {
            x,
            y,
            facing: "down",
            setDepth() {
              return sprite
            },
            setPosition(nx: number, ny: number) {
              sprite.x = nx
              sprite.y = ny
              return sprite
            },
            setFlipX() {
              return sprite
            },
          }
          sprites.push(sprite)
          return sprite
        },
        text() {
          const label = {
            visible: false,
            setVisible(value: boolean) {
              label.visible = value
              return label
            },
            setPosition() {
              return label
            },
            setDepth() {
              return label
            },
            destroy() {},
          }
          return label
        },
      },
    }
    const npcs = spawnNpcs(scene, null, [
      {
        type: "npc",
        x: 64,
        y: 64,
        properties: [
          { name: "npc_id", value: "ysra" },
          { name: "behavior", value: "wander" },
          { name: "radius_tiles", value: 2 },
        ],
      },
    ])
    const start = { x: sprites[0]!.x, y: sprites[0]!.y }
    npcs.update(500, { x: 400, y: 400 })
    expect(sprites[0]!.x !== start.x || sprites[0]!.y !== start.y).toBe(true)
    const nearest = npcs.nearest({ x: sprites[0]!.x, y: sprites[0]!.y }, 48) as {
      npcId?: string
    } | null
    expect(nearest?.npcId).toBe("ysra-venn")

    const talks: string[] = []
    const interact = createInteractions(
      scene,
      [
        {
          type: "npc",
          x: 64,
          y: 64,
          properties: [{ name: "npc_id", value: "ysra" }],
        },
      ],
      {
        onTalk: (ctx: { npcId?: string }) => {
          talks.push(ctx.npcId ?? "")
        },
        onDoor: () => undefined,
        onTravel: () => undefined,
        onSign: () => undefined,
        onChest: () => undefined,
        onHotspot: () => undefined,
      },
    )
    interact.update({ x: sprites[0]!.x, y: sprites[0]!.y })
    await interact.trigger()
    expect(talks).toEqual(["ysra-venn"])
  })

  it("starts ambient updates and respects audio mute", () => {
    const ambient = startAmbient(
      {
        add: {
          circle() {
            return {
              setDepth() {
                return this
              },
              destroy() {},
            }
          },
        },
      },
      null,
      [{ type: "ambient", x: 32, y: 32, properties: [{ name: "sound", value: "harbor" }] }],
    )
    expect(() => ambient.update(16, { x: 32, y: 32 })).not.toThrow()
    ambient.destroy()

    const audio = createAudio({})
    expect(typeof audio.sfx).toBe("function")
    expect(typeof audio.setAmbient).toBe("function")
    expect(typeof audio.mute).toBe("function")
    audio.mute(true)
    expect(() => audio.sfx("ui-blip")).not.toThrow()
    audio.mute(false)
    expect(() => audio.setAmbient("harbor", 0.4)).not.toThrow()
  })
})

