# Eldoria House Rules & Mechanics Decisions

Documented deviations from the D&D 5e SRD and how core mechanics are enforced.

## XP curve (house rule)

**Level N → N+1 requires N × 1000 XP** (level 1→2 at 1,000; 2→3 at 2,000; …).

We deliberately do not use the SRD XP table. The AI DM awards XP in small,
frequent increments; the SRD's steep late-game thresholds (e.g. 305,000 XP for
level 20) would stall progression entirely in this format. The linear-ish curve
keeps a level-up roughly every few sessions at any level. Implemented in
`lib/game/progression.ts` (`xpForNextLevel`).

## Server-authoritative dice (anti-cheat)

Clients never submit roll results. The DM's roll request is re-parsed
server-side from the last narration, rolled with crypto RNG
(`resolvePendingRoll` in `app/actions/game-engine-actions.ts`), and the result
message the DM sees is constructed on the server. Any client action containing
`[DICE ROLL RESULT]` is rejected (`INVALID_ACTION`).

## Death saves

- DC 10; 3 successes = stable at 1 HP (simplification: RAW stabilizes at 0 HP
  unconscious — we wake the character with 1 HP to keep solo games playable).
- Natural 20: back up with 1 HP immediately (RAW).
- Natural 1: two failures (RAW).
- Death-save rolls requested by the DM are applied server-side in a
  transaction; DM `[DEATH_SAVE]` tags are ignored for server-applied saves.

## Spell slots

Full SRD progression tables for all casters (`lib/game/spell-slots.ts`):
full casters (Wizard/Cleric/Druid/Bard/Sorcerer), half casters
(Paladin/Ranger, slots from level 2), Warlock Pact Magic (short-rest refresh).
Slot maximums update on level-up; unspent slots carry over.

- Short rest: hit-die healing; Warlock slots refresh.
- Long rest: full HP, all slots, conditions cleared, death saves reset.
- Spell-cast tags are validated against the class's maximum castable level.

## Multiplayer turn order

`game_sessions.current_turn_player_id` (migration 014) gates actions in
sessions with more than one seat. The first actor claims the turn; it advances
in join order after a completed DM exchange (a pending roll keeps the turn).
The session owner can skip a turn via `advanceTurn`.

## Combat stat blocks

Enemy AC/HP come from a fuzzy SRD lookup (`lib/game/monsters.ts`) with
level-banded defaults for unknown names. Attack actions validate weapon
ownership against the attacker's inventory.
