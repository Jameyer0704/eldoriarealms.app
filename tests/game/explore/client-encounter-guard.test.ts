import { readFileSync } from "node:fs"
import path from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { startExploreCombat } from "@/lib/game/explore/combat-start"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"

const SESSION_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"
const PLAYER_ID = "ffffffff-ffff-4fff-8fff-ffffffffffff"
const USER_ID = "user-client-encounter"

const fixture = vi.hoisted(() => ({
  state: null as MemoryDbState | null,
}))

vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: async () => ({ userId: USER_ID, role: "owner" }),
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: (...args: unknown[]) => createMemoryDb(fixture.state!).select(...(args as [])),
    update: (...args: unknown[]) => createMemoryDb(fixture.state!).update(...(args as [])),
    insert: (...args: unknown[]) => createMemoryDb(fixture.state!).insert(...(args as [])),
    delete: (...args: unknown[]) => createMemoryDb(fixture.state!).delete(...(args as [])),
    transaction: (run: (tx: unknown) => Promise<unknown>) =>
      createMemoryDb(fixture.state!).transaction(run),
  },
}))

function clientStartedEncounter(): ExploreCombatPhase {
  const scene = getExploreSceneByLocationId("loc-harbor-docks")
  if (!scene) throw new Error("missing harbor docks scene")
  return startExploreCombat(
    {
      sessionId: SESSION_ID,
      locationId: scene.locationId,
      source: "hotspot",
      enemyIds: ["dock-thug"],
      playerCell: { row: 14, col: 5 },
      seed: "client-only",
      clientTurn: 3,
    },
    scene,
  ).combat
}

describe("client-only encounter guard", () => {
  beforeEach(() => {
    fixture.state = {
      session: {
        id: SESSION_ID,
        owner_user_id: USER_ID,
        story_memory: { explore: { pos: {}, shops: {}, takenLoot: [], mode: "explore" } },
      },
      player: {
        id: PLAYER_ID,
        session_id: SESSION_ID,
        user_id: USER_ID,
        experience_points: 1000,
        hit_points: 12,
        gold: 4,
      },
      items: [],
    }
  })

  it("rejects a client-authored encounter the server never registered", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    const combat = clientStartedEncounter()
    await expect(patchExploreCombat(SESSION_ID, combat)).rejects.toThrow(/ENCOUNTER|COMBAT|REGISTER/)
    const explore = (fixture.state!.session.story_memory as { explore?: { combat?: unknown } }).explore
    expect(explore?.combat).toBeUndefined()
  })

  it("ignores rewards and damage from a client-only encounter", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    const combat = clientStartedEncounter()
    combat.status = "victory"
    for (const fighter of combat.fighters) {
      if (fighter.team === "enemy") fighter.hp = 0
      if (fighter.team === "player") fighter.hp = 3
    }

    await patchExploreCombat(SESSION_ID, combat).catch(() => undefined)

    expect(fixture.state!.player.experience_points).toBe(1000)
    expect(fixture.state!.player.hit_points).toBe(12)
    expect(fixture.state!.player.gold).toBe(4)

    const engine = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const turnCombat = readFileSync(path.join(process.cwd(), "lib/game/turn/turn-combat.ts"), "utf8")
    expect(`${engine}\n${turnCombat}`).toMatch(/combatIsActive|readRegisteredCombat|registeredEncounter|explore\.combat/)
    expect(engine).toMatch(/parsed\.damageTaken/)
  })
})
