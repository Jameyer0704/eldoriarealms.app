import { describe, expect, it } from "vitest"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { createInteractions } from "@/lib/world2d/interact/index"

function mockSprite(x: number, y: number) {
  return {
    x,
    y,
    anims: { play() { return this } },
    scene: { anims: { exists: () => true } },
    setScale() { return this },
    setOrigin() { return this },
    setDepth() { return this },
    setPosition(nx: number, ny: number) {
      this.x = nx
      this.y = ny
      return this
    },
    setVisible() { return this },
  }
}

function mockScene() {
  const textures = new Set<string>(["npc-marker", "slice-markers", "world-ui"])
  return {
    add: {
      sprite: (x: number, y: number) => mockSprite(x, y),
      image: (x: number, y: number) => mockSprite(x, y),
      text: (x: number, y: number) => ({
        ...mockSprite(x, y),
        setText() { return this },
      }),
      rectangle: () => mockSprite(0, 0),
      container: (x: number, y: number) => ({
        ...mockSprite(x, y),
        list: [],
        setSize() { return this },
        setInteractive() { return this },
        on() { return this },
      }),
    },
    textures: { exists: (k: string) => textures.has(k) },
    anims: {
      exists: () => true,
      create: () => undefined,
    },
    sys: { game: { device: { input: { touch: false }, os: { desktop: true } } } },
  }
}

describe("spawnNpcs and createInteractions contract", () => {
  it("spawns npc objects and reports nearest in range", () => {
    const scene = mockScene()
    const map = {
      tilewidth: 32,
      width: 16,
      height: 16,
      layers: [{ name: "collision", width: 16, height: 16, data: Array(256).fill(0) }],
    }
    const objects = [
      {
        type: "npc",
        x: 64,
        y: 96,
        properties: [
          { name: "npc_id", value: "ysra-venn" },
          { name: "behavior", value: "idle" },
        ],
      },
    ]
    const handle = spawnNpcs(scene as never, map, objects)
    expect(handle.actors).toHaveLength(1)
    handle.update(16, { x: 70, y: 96 })
    const near = handle.nearest({ x: 70, y: 96 }, 48)
    expect(near?.npcId).toBe("ysra-venn")
    expect(handle.nearest({ x: 400, y: 400 }, 48)).toBeNull()
  })

  it("triggers talk when the player is in range", async () => {
    const scene = mockScene()
    const talked: string[] = []
    const interactions = createInteractions(scene as never, [
      { type: "npc", x: 40, y: 40, properties: [{ name: "npc_id", value: "ysra-venn" }] },
    ], {
      onTalk: (ctx) => {
        talked.push(ctx.npc_id)
      },
      onDoor: () => undefined,
      onTravel: () => undefined,
      onSign: () => undefined,
      onChest: () => undefined,
      onHotspot: () => undefined,
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
      mobile: false,
    })
    interactions.update({ x: 42, y: 40 })
    expect(interactions.prompt().visible).toBe(true)
    expect(interactions.prompt().verb).toBe("Talk")
    await interactions.trigger()
    expect(talked).toEqual(["ysra-venn"])
  })

  it("shows Talk at the map npc object, including shipped hs-npc ids", async () => {
    const scene = mockScene()
    const map = {
      tilewidth: 32,
      width: 96,
      height: 54,
      layers: [{ name: "collision", width: 96, height: 54, data: Array(96 * 54).fill(0) }],
    }
    const objects = [
      {
        type: "npc",
        x: 1696,
        y: 928,
        properties: [{ name: "npc_id", value: "hs-npc-ysra-venn" }, { name: "behavior", value: "idle" }],
      },
    ]
    const npcs = spawnNpcs(scene as never, map, objects)
    expect(npcs.actors[0]?.npcId).toBe("ysra-venn")
    expect(npcs.actors[0]?.x).toBe(1696)
    expect(npcs.actors[0]?.y).toBe(928)

    const talked: string[] = []
    const markerYs: number[] = []
    const image = scene.add.image
    scene.add.image = (x: number, y: number) => {
      markerYs.push(y)
      return image(x, y)
    }
    const interactions = createInteractions(scene as never, objects, {
      onTalk: (ctx) => {
        talked.push(ctx.npc_id)
      },
      onDoor: () => undefined,
      onTravel: () => undefined,
      onSign: () => undefined,
      onChest: () => undefined,
      onHotspot: () => undefined,
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
      mobile: false,
    })
    interactions.update({ x: 1696, y: 928 })
    expect(markerYs[0]).toBe(928 - 52)
    expect(interactions.prompt().visible).toBe(true)
    expect(interactions.prompt().verb).toBe("Talk")
    expect(interactions.nearest()?.npcId).toBe("ysra-venn")
    expect(interactions.nearest()?.hotspotId).toBe("hs-ysra")
    await interactions.trigger()
    expect(talked).toEqual(["ysra-venn"])
    interactions.update({ x: 1152, y: 992 })
    expect(interactions.prompt().visible).toBe(false)
  })

  it("prefers talking to a nearby NPC over a closer inspect hotspot", async () => {
    const scene = mockScene()
    const talked: string[] = []
    const inspected: string[] = []
    const interactions = createInteractions(
      scene as never,
      [
        { type: "npc", x: 40, y: 40, properties: [{ name: "npc_id", value: "tomas-briar" }] },
        { type: "hotspot", x: 52, y: 40, properties: [{ name: "label", value: "Toll Slate" }] },
      ],
      {
        onTalk: (ctx) => {
          talked.push(ctx.npc_id)
        },
        onDoor: () => undefined,
        onTravel: () => undefined,
        onSign: () => undefined,
        onChest: () => undefined,
        onHotspot: (id) => {
          inspected.push(id)
        },
        mobile: false,
      },
    )
    interactions.update({ x: 50, y: 40 })
    expect(interactions.prompt().verb).toBe("Talk")
    expect(interactions.nearest()?.npcId).toBe("tomas-briar")
    await interactions.trigger()
    expect(talked).toEqual(["tomas-briar"])
    expect(inspected).toEqual([])
  })

  it("hides a once-chest after it is opened", async () => {
    const scene = mockScene()
    const opened: string[] = []
    const interactions = createInteractions(
      scene as never,
      [
        {
          type: "chest",
          x: 40,
          y: 40,
          properties: [
            { name: "loot_id", value: "i-ferry-rope-bracelet" },
            { name: "once", value: true },
          ],
        },
      ],
      {
        onTalk: () => undefined,
        onDoor: () => undefined,
        onTravel: () => undefined,
        onSign: () => undefined,
        onChest: (loot) => {
          opened.push(typeof loot === "string" ? loot : loot.loot_id)
        },
        onHotspot: () => undefined,
        mobile: false,
      },
    )
    interactions.update({ x: 42, y: 40 })
    expect(interactions.prompt().verb).toBe("Open")
    await interactions.trigger()
    expect(opened).toEqual(["i-ferry-rope-bracelet"])
    interactions.update({ x: 42, y: 40 })
    expect(interactions.prompt().visible).toBe(false)
  })

  it("keeps a once-chest interactable when the open submit fails", async () => {
    const scene = mockScene()
    const interactions = createInteractions(
      scene as never,
      [
        {
          type: "chest",
          x: 40,
          y: 40,
          properties: [
            { name: "loot_id", value: "i-ferry-rope-bracelet" },
            { name: "once", value: true },
          ],
        },
      ],
      {
        onTalk: () => undefined,
        onDoor: () => undefined,
        onTravel: () => undefined,
        onSign: () => undefined,
        onChest: () => false,
        onHotspot: () => undefined,
        mobile: false,
      },
    )
    interactions.update({ x: 42, y: 40 })
    expect(interactions.prompt().verb).toBe("Open")
    await interactions.trigger()
    interactions.update({ x: 42, y: 40 })
    expect(interactions.prompt().visible).toBe(true)
    expect(interactions.prompt().verb).toBe("Open")
  })
})
