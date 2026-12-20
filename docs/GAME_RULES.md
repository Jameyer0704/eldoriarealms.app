# Eldoria House Rules & Mechanics Decisions

Documented deviations from the D&D 5e SRD and how core mechanics are enforced.

## XP curve (house rule)

Experience is cumulative. Level 2 starts at 1,000 XP, level 3 at 2,000 and
level 20 at 19,000. The thresholds stay the same for existing saves. Level 20
stops new XP awards and keeps any XP already earned.

The engine adds 20% to base XP at level 1 and 10% at level 2. A single award
is capped at 600 XP before the Hard bonus. For example, a 100 XP encounter
pays 120 at level 1 on Standard and 150 on Hard. Each step rounds down.
Narrated encounters award XP once on resolution, with 50–100 for a minor
threat, 150–250 for a major threat and 300–550 for a boss.

The server applies all earned levels together. Each level adds the class hit
die plus the Constitution modifier, with a minimum of 1 HP. Same-turn damage
applies after the increase. Leveling cannot revive a dying hero. Expended
slots stay expended, including when Warlock pact slots change rank.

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

Named foes use whole-word matches in `lib/game/monsters.ts`. The longest
match wins, so a dire wolf keeps its own stats. For unknown enemies, armor
class rises with proficiency and HP scales each level. Weapon attacks
require a carried weapon or an unarmed strike. Bows use Dexterity and finesse
weapons use the better of Strength and Dexterity. A natural 1 misses, and a
natural 20 rolls twice the damage dice with the modifier applied once.

## Explore encounters

At a location with a fight, open Options and select the opponent. Rolling
initiative commits the previous story turn. A reload resumes the fight.
The active hero uses their saved HP, armor class and ability scores. In a
party, the next seat acts after victory, withdrawal or defeat.

| Difficulty | Enemy AC | Incoming damage | XP after the starter bonus |
| --- | --- | --- | --- |
| Story | −2, minimum 8 | Half, minimum 1 on a hit | ×1 |
| Standard | Unchanged | Unchanged | ×1 |
| Hard | +2 | ×1.25 | ×1.25 |

- Each square costs 5 feet. Approach follows the shortest open route and
  stops beside the opponent. Dash adds 30 feet. Monks and Rogues spend
  their bonus action first. Walls block attacks, including diagonal corners.
- Fighters, Barbarians, Rangers, Monks and Paladins attack twice from level 5.
  Fighters gain a third attack at 11 and a fourth at 20. Rogues roll a
  single precision strike, starting at 2d6 and gaining a die at 5, 11 and 17.
- Full casters and Warlocks can use a 30-foot cantrip without a spell slot.
  Cantrips gain a die at levels 5, 11 and 17. At level 5, non-Cleric cantrips
  step up one die size and all cantrips add the casting modifier once.
  Warlocks add that modifier from level 1.
- A matching boss stance adds +2 to hit for the current phase. The displayed
  percentages include this bonus and the natural 1 and 20 rules.

A victory grants its XP, gold and catalog items once per campaign. The server
saves the rewards, character changes and completion flag in one transaction.
Retreat keeps damage taken. Defeat ends the encounter and applies the
campaign's recovery rule. Neither outcome grants rewards.

Ordinary loot starts at 65% common, 26% uncommon, 8% rare and 1% epic.
At levels 5, 9, 13 and 17, four percentage points move from common to rare
and one to epic. Rolls use only available regional tiers and exclude items
reserved for story events. Each boss has its own fixed drops.

## Balance checks

Run `npm run test -- tests/game/combat-balance.test.ts tests/game/explore`
for the seeded simulations and combat controls. The separate
`npm --prefix tests/postgres test` suite exercises rewards, replay protection,
rewinds and rollback against a disposable local database.
