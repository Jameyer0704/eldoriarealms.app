import { afterAll, beforeAll, expect, it } from "vitest"
import { createFixtureTables, engine } from "./database.mjs"
import { WORLD2D_POSITION_UPDATE_SQL } from "@/lib/world2d/player/position-write"

const SESSION_ID = "world2d-pos-race"
const OWNER_ID = "world2d-pos-owner"

async function readMemory() {
  const result = await engine.query("SELECT story_memory FROM game_sessions WHERE id = $1", [SESSION_ID])
  return result.rows[0].story_memory
}

beforeAll(async () => {
  await createFixtureTables()
  await engine.query(
    `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role, "turnCredits")
     VALUES ($1, 'Fixture', 'world2d-pos@example.invalid', false, now(), now(), 'user', 0)`,
    [OWNER_ID],
  )
  await engine.query(
    `INSERT INTO game_sessions (id, owner_user_id, name, status, max_players, invite_only, summary_events_count, story_memory, created_at, updated_at)
     VALUES ($1, $2, 'Race', 'playing', 1, false, 0, $3::jsonb, now(), now())`,
    [
      SESSION_ID,
      OWNER_ID,
      JSON.stringify({
        explore: {
          pos: {},
          shops: {},
          takenLoot: [],
          mode: "explore",
          combat: { status: "active", encounterId: "enc-1" },
          quest: { id: "q-slice", stage: 2 },
        },
        questFlags: { "q-slice": 2 },
      }),
    ],
  )
})

afterAll(async () => {
  await engine.close()
})

it("a stale full-object position write clobbers concurrent combat and quest keys", async () => {
  const stale = await readMemory()
  await engine.query(
    `UPDATE game_sessions
     SET story_memory = jsonb_set(story_memory, '{explore,combat}', $1::jsonb, true)
     WHERE id = $2`,
    [JSON.stringify({ status: "victory", encounterId: "enc-1" }), SESSION_ID],
  )
  const rewritten = {
    ...stale,
    explore: {
      ...stale.explore,
      world2d: { regionId: "rivervale", tileX: 40, tileY: 28, facing: "down" },
    },
  }
  await engine.query(`UPDATE game_sessions SET story_memory = $1::jsonb WHERE id = $2`, [
    JSON.stringify(rewritten),
    SESSION_ID,
  ])
  const after = await readMemory()
  expect(after.explore.combat.status).toBe("active")
})

it("a field-scoped position write keeps concurrent combat and quest keys", async () => {
  await engine.query(
    `UPDATE game_sessions
     SET story_memory = $1::jsonb
     WHERE id = $2`,
    [
      JSON.stringify({
        explore: {
          pos: {},
          shops: {},
          takenLoot: [],
          mode: "explore",
          combat: { status: "active", encounterId: "enc-1" },
          quest: { id: "q-slice", stage: 2 },
        },
        questFlags: { "q-slice": 2 },
      }),
      SESSION_ID,
    ],
  )

  await Promise.all([
    engine.query(
      `UPDATE game_sessions
       SET story_memory = jsonb_set(
         jsonb_set(story_memory, '{explore,combat}', $1::jsonb, true),
         '{explore,quest}',
         $2::jsonb,
         true
       )
       WHERE id = $3`,
      [
        JSON.stringify({ status: "victory", encounterId: "enc-1" }),
        JSON.stringify({ id: "q-slice", stage: 3 }),
        SESSION_ID,
      ],
    ),
    engine.query(`UPDATE game_sessions SET story_memory = ${WORLD2D_POSITION_UPDATE_SQL} WHERE id = $2`, [
      JSON.stringify({ regionId: "rivervale", tileX: 46, tileY: 29, facing: "left" }),
      SESSION_ID,
    ]),
  ])

  const after = await readMemory()
  expect(after.explore.world2d).toEqual({
    regionId: "rivervale",
    tileX: 46,
    tileY: 29,
    facing: "left",
  })
  expect(after.explore.combat).toEqual({ status: "victory", encounterId: "enc-1" })
  expect(after.explore.quest).toEqual({ id: "q-slice", stage: 3 })
  expect(after.questFlags).toEqual({ "q-slice": 2 })
})

it("an interleaved old read-modify-write position save loses a concurrent quest patch", async () => {
  const initial = {
    explore: {
      pos: {},
      shops: {},
      takenLoot: [],
      mode: "explore",
      world2d: { regionId: "rivervale", tileX: 48, tileY: 28, facing: "down" },
      quest: { id: "q-slice", stage: 2 },
    },
    questFlags: { "q-slice": 2 },
  }
  await engine.query(`UPDATE game_sessions SET story_memory = $1::jsonb WHERE id = $2`, [
    JSON.stringify(initial),
    SESSION_ID,
  ])
  const stalePosition = await readMemory()
  const staleQuest = await readMemory()
  await engine.query(`UPDATE game_sessions SET story_memory = $1::jsonb WHERE id = $2`, [
    JSON.stringify({
      ...staleQuest,
      explore: { ...staleQuest.explore, quest: { id: "q-slice", stage: 3 } },
      questFlags: { "q-slice": 3 },
    }),
    SESSION_ID,
  ])
  await engine.query(`UPDATE game_sessions SET story_memory = $1::jsonb WHERE id = $2`, [
    JSON.stringify({
      ...stalePosition,
      explore: {
        ...stalePosition.explore,
        world2d: { regionId: "rivervale", tileX: 46, tileY: 29, facing: "left" },
      },
    }),
    SESSION_ID,
  ])
  const after = await readMemory()
  expect(after.explore.world2d.tileX).toBe(46)
  expect(after.questFlags).toEqual({ "q-slice": 2 })
  expect(after.explore.quest.stage).toBe(2)
})

it("an interleaved atomic position save and quest/explore patch lose neither write", async () => {
  await engine.query(
    `UPDATE game_sessions SET story_memory = $1::jsonb WHERE id = $2`,
    [
      JSON.stringify({
        explore: {
          pos: {},
          shops: {},
          takenLoot: [],
          mode: "explore",
          world2d: { regionId: "rivervale", tileX: 48, tileY: 28, facing: "down" },
          quest: { id: "q-slice", stage: 2 },
        },
        questFlags: { "q-slice": 2 },
      }),
      SESSION_ID,
    ],
  )

  await Promise.all([
    engine.query(
      `UPDATE game_sessions
       SET story_memory = jsonb_set(
         jsonb_set(story_memory, '{explore,quest}', $1::jsonb, true),
         '{questFlags}',
         $2::jsonb,
         true
       )
       WHERE id = $3`,
      [JSON.stringify({ id: "q-slice", stage: 3 }), JSON.stringify({ "q-slice": 3 }), SESSION_ID],
    ),
    engine.query(`UPDATE game_sessions SET story_memory = ${WORLD2D_POSITION_UPDATE_SQL} WHERE id = $2`, [
      JSON.stringify({ regionId: "rivervale", tileX: 46, tileY: 29, facing: "left" }),
      SESSION_ID,
    ]),
  ])

  const after = await readMemory()
  expect(after.explore.world2d).toEqual({
    regionId: "rivervale",
    tileX: 46,
    tileY: 29,
    facing: "left",
  })
  expect(after.explore.quest).toEqual({ id: "q-slice", stage: 3 })
  expect(after.questFlags).toEqual({ "q-slice": 3 })
})
