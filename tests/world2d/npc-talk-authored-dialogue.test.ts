// @vitest-environment jsdom
import { cpSync, readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DialoguePanel } from "@/components/world2d/dialogue-panel"
import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { finishOtherQuestOffers } from "@/tests/helpers/finished-quest-offers"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import { selectNpcTalkDialogue } from "@/lib/world2d/npc/select-talk-dialogue"
import { beginNpcTalk, commitNpcTalk } from "@/lib/world2d/npc/talk"

const auth = vi.hoisted(() => ({ requirePlayUser: vi.fn() }))
vi.mock("@/lib/auth", () => ({ requirePlayUser: auth.requirePlayUser }))

const override = vi.hoisted(() => ({ root: undefined as string | undefined }))
vi.mock("@/lib/game/quests/pack", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/game/quests/pack")>()
  return {
    ...actual,
    loadQuestPack: (options?: Parameters<typeof actual.loadQuestPack>[0]) =>
      actual.loadQuestPack(override.root ? { contentRoot: override.root } : options),
  }
})
vi.mock("@/lib/content/authored", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content/authored")>()
  return {
    ...actual,
    loadAuthoredDialogue: (options?: Parameters<typeof actual.loadAuthoredDialogue>[0]) =>
      actual.loadAuthoredDialogue(override.root ? { contentRoot: override.root } : options),
    loadAuthoredLocations: (options?: Parameters<typeof actual.loadAuthoredLocations>[0]) =>
      actual.loadAuthoredLocations(override.root ? { contentRoot: override.root } : options),
  }
})

const roots: string[] = []
function contentRoot(dialogue: unknown[]) {
  const root = mkdtempSync(join(tmpdir(), "eldoria-talk-"))
  roots.push(root)
  cpSync(join(process.cwd(), "content/eldoria"), root, { recursive: true })
  // Replace existing dialogue so these cases have a single, predictable NPC set.
  rmSync(join(root, "dialogue"), { recursive: true })
  mkdirSync(join(root, "dialogue"), { recursive: true })
  writeFileSync(join(root, "dialogue/test.json"), JSON.stringify(dialogue))
  return root
}

type Save = Record<string, any>
function moveQuestOffer(root: string) {
  const file = join(root, "quests/batch-01-harbor.json")
  const quests = JSON.parse(readFileSync(file, "utf8")) as Save[]
  const quest = quests.find((q) => q.id === "q-harbor-bell-keepers-lantern")!
  quest.start_when = { type: "flag", flag: "fixture_offer_not_ready" }
  writeFileSync(file, JSON.stringify(quests))
}

function save(status?: "active" | "complete"): Save {
  const memory = structuredClone(createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })) as unknown as Save
  memory.clock = { day: 1, time: "dusk" }
  memory.questProgress = status
    ? [
        {
          questId: "q_harbor_bell_keepers_lantern",
          status,
          currentStepIds: [],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ]
    : []
  memory.quests = []
  return memory
}

function record(
  id: string,
  context: "greeting" | "idle",
  conditions?: Record<string, unknown>,
  rating = "pg13",
) {
  return {
    id,
    npc_id: "mara",
    context,
    ...(conditions ? { conditions } : {}),
    lines: [{ speaker: "npc", text: "Text for " + id }],
    rating,
  }
}

function talk(memory: Save, npcId = "mara") {
  return commitNpcTalk({
    npcId,
    mapId: "harbor_estuary",
    locationId: "loc-moon-garden",
    memory,
  })
}

describe("authored dialogue through the 2D NPC talk path", () => {
  it.each(["greeting", "idle"] as const)(
    "%s hook is shown before completion and hidden afterwards",
    (context) => {
      const root = contentRoot([
        record("qa-hook", context, {
          location_id: "loc-moon-garden",
          time: "dusk",
          hide_when_quest_complete: "q-harbor-bell-keepers-lantern",
        }),
        record("qa-ambient", context),
      ])
      for (const status of [undefined, "active"] as const) {
        const memory = finishOtherQuestOffers(save(status), ["q_harbor_bell_keepers_lantern"])
        // Keep this dialogue-filter fixture unstarted by making its quest unavailable.
        if (!status) moveQuestOffer(root)
        const ctx = talk(memory)
        expect(selectNpcTalkDialogue(ctx.dialogueRequest!, { contentRoot: root })).toEqual({
          id: "qa-hook",
          context,
          text: "Text for qa-hook",
        })
      }
      const memory = finishOtherQuestOffers(save("complete"))
      const ctx = beginNpcTalk({
        npcId: "mara",
        mapId: "harbor_estuary",
        locationId: "loc-moon-garden",
        memory,
      }).context
      expect(selectNpcTalkDialogue(ctx.dialogueRequest!, { contentRoot: root })?.id).toBe("qa-ambient")
      expect(selectNpcTalkDialogue(talk(memory).dialogueRequest!, { contentRoot: root })?.id).toBe(
        "qa-ambient",
      )
    },
  )

  it("keeps unconditional lines, respects other conditions, and never sends mature lines", () => {
    const root = contentRoot([
      record("qa-mature", "greeting", undefined, "mature"),
      record("qa-morning", "greeting", { time: "morning" }),
      record("qa-elsewhere", "greeting", { location_id: "loc-harbor-docks" }),
      record("qa-ambient", "idle"),
    ])
    for (const memory of [finishOtherQuestOffers(save()), finishOtherQuestOffers(save("complete"))]) {
      expect(selectNpcTalkDialogue(talk(memory).dialogueRequest!, { contentRoot: root })?.id).toBe(
        "qa-ambient",
      )
    }
    expect(selectNpcTalkDialogue(talk(save(), "nobody-xyz").dialogueRequest!, { contentRoot: root })).toBeNull()
    const dead = save()
    dead.world = { ...dead.world, deadNpcIds: ["mara"] }
    expect(selectNpcTalkDialogue(talk(dead).dialogueRequest!, { contentRoot: root })).toBeNull()
  })

  it("uses the Harbor hook mapping and handles older saves without the NPC row", () => {
    const root = contentRoot([
      record("harbor11-hook-58", "greeting", { location_id: "loc-moon-garden" }),
    ])
    const memory = save()
    memory.npcs = (memory.npcs ?? []).filter((n: Save) => n.id !== "mara")
    memory.companions = (memory.companions ?? []).filter((n: Save) => n.id !== "mara")
    memory.questProgress = [{
      questId: "q_harbor_bell_keepers_lantern",
      status: "active",
      currentStepIds: [],
      doneStepIds: [],
      branchChoices: {},
      updatedTurn: 1,
    }]
    finishOtherQuestOffers(memory)
    const before = beginNpcTalk({
      npcId: "mara",
      mapId: "harbor_estuary",
      locationId: "loc-moon-garden",
      memory,
    }).context
    expect(selectNpcTalkDialogue(before.dialogueRequest!, { contentRoot: root })?.id).toBe(
      "harbor11-hook-58",
    )
    expect(memory.npcs.some((n: Save) => n.id === "mara")).toBe(false)
    const journalOnly = save()
    journalOnly.quests = [{ id: "q-harbor-bell-keepers-lantern", status: "complete" }]
    finishOtherQuestOffers(journalOnly)
    expect(
      selectNpcTalkDialogue(talk(journalOnly).dialogueRequest!, { contentRoot: root }),
    ).toBeNull()
  })

  it("captures a snapshot without including unrelated personal save data", () => {
    const memory = save()
    memory.playerNotes = "private note"
    const ctx = talk(memory)
    memory.questProgress = save("complete").questProgress
    expect(ctx.dialogueRequest!.memory.questProgress).toEqual([])
    expect(JSON.stringify(ctx.dialogueRequest)).not.toContain("private note")
    expect(
      buildNpcTalkContext({ npcId: "mara", mapId: "harbor", locationId: "loc-moon-garden" })
        .dialogueRequest,
    ).toBeUndefined()
  })
})

describe("2D dialogue panel", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    auth.requirePlayUser.mockReset()
    auth.requirePlayUser.mockResolvedValue({ id: "test-player" })
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("renders the shipped greeting returned for a committed conversation", async () => {
    const ctx = talk(finishOtherQuestOffers(save()))
    const selected = await getWorld2dNpcDialogue(ctx.dialogueRequest!)
    expect(selected).not.toBeNull()
    await act(async () => {
      root.render(createElement(DialoguePanel, { open: true, context: ctx }))
    })
    expect(container.textContent).toContain(selected!.text.split("\n")[0])
    expect(auth.requirePlayUser).toHaveBeenCalled()
  })

  it("renders completion filtering through the real talk function, server action and panel", async () => {
    // Redirect only the content source; selection, server action and rendering remain real.
    override.root = contentRoot([
      record("qa-panel-hook", "greeting", {
        hide_when_quest_complete: "q-harbor-bell-keepers-lantern",
      }),
      record("qa-panel-ambient", "idle"),
    ])
    try {
      await act(async () => {
        root.render(createElement(DialoguePanel, { open: true, context: talk(finishOtherQuestOffers(save("active"))) }))
      })
      expect(container.textContent).toContain("Text for qa-panel-hook")

      const completed = talk(finishOtherQuestOffers(save("complete")))
      await act(async () => {
        root.render(createElement(DialoguePanel, { open: true, context: completed }))
      })
      expect(container.textContent).not.toContain("Text for qa-panel-hook")
      expect(container.textContent).toContain("Text for qa-panel-ambient")
    } finally {
      override.root = undefined
    }
  })

  it("retains the original panel text when unauthorized or explicitly overridden", async () => {
    const ctx = talk(finishOtherQuestOffers(save()))
    auth.requirePlayUser.mockRejectedValue(new Error("AUTH_REQUIRED"))
    await act(async () => {
      root.render(createElement(DialoguePanel, { open: true, context: ctx }))
    })
    expect(container.textContent).toContain(`${ctx.name} is here at ${ctx.locationName}.`)

    auth.requirePlayUser.mockReset()
    auth.requirePlayUser.mockResolvedValue({ id: "test-player" })
    await act(async () => {
      root.render(createElement(DialoguePanel, { open: true, context: talk(save()), body: "Custom body" }))
    })
    expect(container.textContent).toContain("Custom body")
    expect(auth.requirePlayUser).not.toHaveBeenCalled()
  })
})

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true })
})
