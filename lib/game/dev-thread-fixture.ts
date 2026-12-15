import { encodeCharacterMeta, type CharacterMeta } from "@/lib/game/character-meta"
import type { GameEvent, GameSession, Player } from "@/lib/types"

/** Dev-only id. The preview route 404s when NODE_ENV is production. */
export const DEV_THREAD_FIXTURE_ID = "fixture-thread"

export function devThreadFixtureEvents(): GameEvent[] {
  return [
    {
      id: "fixture-narration",
      session_id: DEV_THREAD_FIXTURE_ID,
      event_type: "narration",
      player_id: null,
      created_at: "2026-12-14T00:00:00.000Z",
      message:
        "The stair lights one lamp at a time. Seraphine waits with a glove on the rail, and the tide has reached the third step. She does not look away from you.\n__choices__:" +
        JSON.stringify([
          "risk: Step into the water",
          "heart: Offer her your coat",
          "wit: Ask who moved the lamps",
        ]),
    },
  ]
}

export function devThreadFixtureSession(): GameSession {
  const now = new Date("2026-12-14T00:00:00.000Z")
  return {
    id: DEV_THREAD_FIXTURE_ID,
    owner_user_id: "fixture-user",
    name: "The Sunken Court",
    status: "playing",
    max_players: 1,
    invite_token: null,
    invite_only: false,
    content_mode: "standard",
    current_story_step: null,
    current_turn_player_id: "fixture-player",
    story_summary: null,
    summary_events_count: 0,
    story_memory: {
      version: 1,
      starterScenarioId: "sunken-court",
      tideglass: {
        version: 1,
        moves: ["writ", "trade", "pact", "restore", "bell", "dive", "share", "sing", "court"],
        diveDie: 8,
      },
      quests: [
        {
          id: "quest_sunken-court",
          kind: "main",
          status: "active",
          title: "Keep your name on the ledger",
          reward: "",
          objectives: [{ id: "start", text: "Learn who adds names to the forgetting ledger", done: false }],
        },
      ],
      places: ["The Sunken Court"],
      scene: { where: "The Sunken Court", present: ["Seraphine"], timeOfDay: "night", tension: 2, beat: "quiet" },
      npcs: [],
      companions: [
        {
          id: "seraphine",
          name: "Seraphine",
          role: "Court companion",
          affection: 4,
          recruited: true,
          romanceable: true,
          primary: true,
        },
      ],
      lastChoice: { stake: "heart", text: "You stayed when the lamps went out." },
    },
    created_at: now,
    started_at: now,
    updated_at: now,
  }
}

const DEV_FIXTURE_META: CharacterMeta = {
  gender: "woman",
  pronouns: "she/her",
  hair: "auburn",
  eyes: "green",
  style: "velvet court gown",
  archetypeTitle: "The Enchantress",
  archetypeId: "enchantress",
}

export function devThreadFixturePlayer(): Player {
  const now = new Date("2026-12-14T00:00:00.000Z")
  return {
    id: "fixture-player",
    session_id: DEV_THREAD_FIXTURE_ID,
    user_id: "fixture-user",
    player_token: null,
    player_name: "Mira",
    character_name: "Mira Vale",
    character_class: "Bard",
    character_race: "Human",
    background: null,
    alignment: null,
    level: 1,
    experience_points: 0,
    hit_points: 10,
    max_hit_points: 10,
    armor_class: 12,
    strength: 10,
    dexterity: 14,
    constitution: 12,
    intelligence: 12,
    wisdom: 13,
    charisma: 16,
    gold: 0,
    location: "The drowned stair",
    spells: [],
    is_ready: true,
    created_at: now,
    updated_at: now,
    proficient_skills: [],
    proficient_saves: [],
    spell_slots: {},
    spell_slots_max: {},
    conditions: encodeCharacterMeta([], DEV_FIXTURE_META),
    death_save_successes: 0,
    death_save_failures: 0,
    is_dying: false,
    asi_points: 0,
  }
}
