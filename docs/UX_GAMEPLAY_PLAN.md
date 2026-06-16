# Eldoria — 10-Phase UX / UI & Gameplay Plan

Date: 2026-06-15
Scope: **UX/UI and gameplay-feel only.** This plan deliberately excludes infra,
security, billing, data integrity, and AI-cost work — those live in
`docs/IMPROVEMENT_PLAN.md` and are assumed largely shipped. Everything here is
directly executable by a frontend engineer against the real components.

## How to read this

The stability overhaul made Eldoria *functional* — server-authoritative dice,
SSE realtime, decomposed `GameBoard`, full 5e systems in `lib/game/*`. But the
surface is **utilitarian**: small slate cards with `oklch` chart accents, a
chat-log story feed, a flavor-only dice panel that doesn't animate the result
that matters, conditions stored but barely visualized, spell slots you can see
but not *spend*, and a tutorial that promises features ("NPCs remember you,"
quests, voice) the game only half-delivers. The grimoire design language
(`.panel-ornate`, `.btn-ember`, `.btn-rune`, `.text-gilt`, `.divider-ornate`,
`.eyebrow`, `.reveal`, `.bg-arcane`, `.grain`, Cinzel + Crimson Text) exists in
`app/globals.css` but is **almost entirely unused inside the game** — the board
renders generic shadcn `Card`/`Badge` on `bg-card/50`. This plan closes the gap
between the systems we built and the *experience* of using them.

**Ordering rationale.** Phases follow the player's actual journey and
escalating payoff, not internal architecture:

1. The first 90 seconds (onboarding + character creation) decide retention.
2. The narration reading experience is where 90% of play-time is spent.
3. Dice + action feedback is the core feedback loop on every turn.
4. Combat is the highest-stakes, most-confusing moment.
5. The character sheet/inventory is the second-most-visited surface.
6. World/exploration gives the loop a sense of place and progress.
7. Audiovisual immersion is the differentiator (images/TTS/mature tone).
8. Mobile polish — most sessions are phone sessions.
9. Accessibility & comfort — table stakes, and currently weak.
10. Empty/loading/error states + retention/delight — the final coat of polish.

Phases 1–4 are the critical path (acquisition → core loop). 5–7 deepen
engagement. 8–9 widen reach. 10 is the gloss that makes people come back and
tell friends. Phases can overlap, but ship the design-token foundation (a
Phase 0 task folded into Phase 1) before the visual phases.

## Design north star

**"An illuminated grimoire that's telling you a story."** Warm ink-black,
candle-gold, blood-crimson. Cinzel for headings, Crimson Text for narrative.
Every surface should feel hand-bound and lit by candlelight, never like a SaaS
dashboard. Motion is *deliberate and weighty* (the `cubic-bezier(0.22,1,0.36,1)`
ease already in `globals.css`), dice land with consequence, and the DM's words
are the hero of the screen. Reduced-motion and accessibility are first-class,
not afterthoughts.

**What "done" looks like.** A new player reaches their first DM narration in
under 60 seconds, reads it in beautiful serif prose that streams in like it's
being written, rolls a die that *feels* like it decided their fate, sees their
wounds and conditions on a character sheet that looks like a spell-scribe drew
it, and at the end gets a "previously on…" recap that makes them want to open
the app tomorrow. Lighthouse a11y ≥ 95 on every screen; the grimoire tokens are
used everywhere; zero "generic shadcn card on a dark background" surfaces remain
in the game view.

---

## Phase 1 — First-run onboarding & character creation: guided, flavorful, fast

*Theme: earn the player in 60 seconds without lying about features.*

**Goals**
- Collapse today's two overlapping flows (`components/onboarding.tsx` AND
  `components/character-creator.tsx`, plus the lobby's "Your Name") into one
  coherent funnel with a single source of truth for name + settings.
- Make the fast path genuinely fast and the deep path genuinely flavorful.
- Stop over-promising: the tutorial currently advertises "NPCs remember you,
  quests adapt," named towns, and persistent world systems that were removed —
  align copy with reality (Phase 6 decides what to re-surface).

**Key tasks**
- **Unify the funnel.** `components/onboarding.tsx` and
  `components/character-creator.tsx` both implement quickstart presets, AI-
  feature toggles, and name entry with *different* preset lists (Thorin/Lyra vs
  Ser Roland/Elariel) and different stat arrays. Pick `character-creator.tsx`'s
  preset set (it uses valid standard-array stats and writes through
  `createCharacter`) as canonical; have `onboarding.tsx` hand off to it instead
  of calling `joinGameSession` with a hardcoded `"Fighter"/"Human"`. One name
  key: `localStorage "eldoria_player_name"` (already read by the creator and
  lobby) — onboarding must write it too.
- **Re-skin both in the grimoire system.** Replace the generic
  `min-h-dvh bg-background` + plain `Card` shells with `.bg-arcane .grain` page
  backdrops, `.panel-ornate` cards, `.eyebrow` section labels, `.text-gilt`
  titles, and `.btn-ember` for the primary "Start Adventure" CTA / `.btn-rune`
  for secondary. Use `.reveal reveal-1..6` for staggered card entrance. The
  amber-500 hardcodes in `character-creator.tsx` (`text-amber-500`) should
  become `text-primary`/`text-gilt` for token consistency.
- **Time-to-first-action budget.** Quick Start should go preset → game in one
  tap after name. Today onboarding's quickstart creates the session AND player
  inline (good), but the lobby's "single player" path routes to a *separate*
  `CharacterCreator` screen — make the Quick Start preset cards there finish
  immediately (they already do via `handleQuickStart`) and prefetch
  `/game/[id]` with `router.prefetch` so the transition is instant.
- **Flavor the manual creator.** The 5–6 step wizard
  (`character-creator.tsx`) is clean but flat. Add: a one-line "portrait" motif
  per race/class using existing lucide icons in a `.corners` framed tile; live
  ability-modifier preview (already computes `getModifier`) shown as gilt chips;
  a final **"review your hero" summary card** before "Begin Adventure" showing
  derived HP, AC, starting equipment, and known spells — so the player sees the
  character they built before committing.
- **Backstory hook (cheap, high-payoff).** Add an optional free-text
  "A line about your past…" on the name step, persisted to the character and
  fed into `initializeGameStory` so the opening narration references it. This is
  the single biggest "this AI knows *me*" moment available for near-zero cost.
- **Fix the dishonest tutorial copy.** In `onboarding.tsx` `TUTORIAL_SLIDES`
  and `settings-panel.tsx` `HOW_TO_PLAY_SLIDES`, remove/soften claims about
  persistent quests and NPC memory until Phase 6 ships the lightweight version.
  Keep dice/combat/character slides — they're accurate.

**Exit criteria**
- One funnel; no duplicate preset lists; name persisted once and reused
  everywhere. Time-to-first-DM-narration (Quick Start path, warm cache) ≤ 60s,
  measured from "Start Adventure" tap to first `narration` event painted.
- Onboarding/creator screens use `.panel-ornate`/`.btn-ember`/`.eyebrow` tokens;
  no raw `bg-background` card-on-flat-color screens remain in the funnel.
- Manual creator ends on a review summary; optional backstory reaches the
  opening narration in a playtest.
- No tutorial copy describes a feature the game doesn't currently deliver.

---

## Phase 2 — The narration reading experience: typography, pacing, streaming

*Theme: the DM's words are the product — treat them like a printed novel.*

**Goals**
- Make `components/hud/narration-panel.tsx` feel like reading an illuminated
  manuscript: measured line length, real drop-cap/heading hierarchy, generous
  rhythm, and **streaming text** so the DM appears to write live.
- Improve history navigation for long sessions (no "scroll forever").

**Key tasks**
- **Stream the DM narration.** Today `sendPlayerAction` (server action) returns
  only after the full DM turn; the UI shows a static "weaving your tale…"
  skeleton, then the whole block snaps in. Move the DM call to `streamText`
  (AI SDK) behind a route/streamed action and render tokens progressively in
  `EventMessage` for the latest `narration`. This is the single largest
  perceived-latency win in the app. Keep the optimistic player echo
  (`optimisticAction` in `game-board.tsx`) and append the streaming DM block
  beneath it. Honor `prefers-reduced-motion` by disabling the per-token
  cursor/typewriter and just chunking on paragraph boundaries.
- **Typography pass on `formatNarration`.** Constrain narrative width to
  `max-w-[68ch]` for readability; bump the body to the existing
  `text-[15px] sm:text-base` but raise `leading-[1.8]`. Add a **gilt drop-cap**
  on the first paragraph of each narration block (`first-letter:` utilities,
  `font-display`, `.text-gilt`). Render `**headers**` through
  `.eyebrow`/`.divider-ornate` instead of the current plain
  `font-display text-primary` line. Dialogue (`"…"`) already gets a color — give
  it a subtle left rule so spoken lines read as spoken.
- **Re-skin the narration card.** The DM block is `bg-primary/10 border-
  primary/20`; replace with `.panel-ornate` and a small candle-gold
  `.divider-ornate` under the "Dungeon Master" header. Player-action rows stay
  compact but should read as a scribbled margin note (italic Crimson, a thin
  `chart-5` left border) — they already use chart-5; formalize it.
- **Message grouping.** Consecutive same-author events should visually group
  (single avatar, tighter spacing) instead of repeating the DM header every
  block. Group by `event_type` + author within a short time window.
- **History navigation.** Add a lightweight "jump" affordance: a floating
  "↓ newest" pill when scrolled up (the panel auto-scrolls in `game-board.tsx`
  via `scrollRef` — suppress autoscroll when the user has scrolled up, and show
  the pill instead). Add an optional **chapter rail**: when the rolling
  `story_summary` updates (every `SUMMARY_BATCH` events), insert a subtle
  `.divider-ornate` "— later —" chapter break so long logs have landmarks.
- **Read-state polish.** The "weaving your tale…" loader is fine but the
  `Sparkles animate-spin` reads as a spinner, not magic — swap to a candle-
  flicker (reuse `animate-pulse-glow` from globals.css) and rotate flavor lines
  ("consulting the omens…", "the ink dries…").

**Exit criteria**
- DM narration streams token/paragraph-by-paragraph; first visible DM text
  ≤ 1.5s after send on a warm path; reduced-motion users get chunked (non-
  typewriter) reveal.
- Narrative column ≤ 68ch, drop-cap on block openers, headers use
  `.eyebrow`/`.divider-ornate`; narration card uses `.panel-ornate`.
- Scrolling up stops autoscroll and reveals a "newest" pill; chapter breaks
  appear at summary boundaries.

---

## Phase 3 — Dice & action feedback: animated rolls, clear success/fail, juice

*Theme: the die that decides your fate should look like it decided your fate.*

**Goals**
- Reconcile the **two parallel dice UIs** and make the *authoritative* result
  the animated hero, not the flavor roller.
- Give every action crisp success/fail/crit feedback with weight.

**Key tasks**
- **Fix the core dissonance.** Today `components/dice-roller.tsx` animates a
  *fake* client roll, while the real, server-authoritative result arrives later
  as a `dice_roll` event rendered by `DiceRollDisplay` in `narration-panel.tsx`
  (`handleDiceRoll` → `resolvePendingRoll`). Players animate a number that
  doesn't matter, then a different number appears in the log. **Re-wire so the
  animation resolves *to* the server result:** call `resolvePendingRoll`, then
  run the tumbling animation and land on the actual rolled value parsed from the
  returned `dice_roll` event. The "🎲 Auto-Roll & Continue" button
  (`dice-panel-content.tsx`) becomes the primary, full-screen-worthy moment.
- **A real d20 moment.** When a `pendingDiceRoll` exists (banner in
  `game-board.tsx`), present a focused roll affordance — a large gold-rimmed d20
  (`.corners`, `.panel-ornate`, `animate-pulse-glow`) showing the requested die,
  modifier, purpose, and DC. On roll: tumble (reuse `animate-shake` + the
  existing crypto-driven `animatedNumber` cycle), then settle with a snap and a
  result flourish.
- **Outcome theater.** `DiceRollDisplay` already computes `isCrit`/`isCritFail`/
  DC pass-fail — make it *land*: a brief gold burst + `CRITICAL!` for nat-20
  (it has the badge; add a one-shot glow/scale), a crimson screen-edge vignette
  + `animate-shake` for a fumble, and a clear "DC 14 — Pass/Fail" verdict chip
  that color-codes via `accent`/`destructive`. Add success/fail haptic
  (`navigator.vibrate`) on mobile.
- **Tie modifiers to the sheet.** The banner shows `+modifier` but not *why*.
  Show "(DEX +3, prof +2)" sourced from `lib/game/skills.ts`
  `getAllSkillBonuses` so the player learns their character through rolls.
- **Quick-action feedback.** `quick-actions.tsx` buttons fire actions silently;
  add a press state and disable-with-spinner during the in-flight turn so combat
  taps feel responsive.
- **Audio (optional, gated).** A short dice-clatter + a crit chime, behind a
  settings toggle, respecting reduced-motion/mute.

**Exit criteria**
- One dice path: the animated roll lands on the server-authoritative value; no
  scenario where the animated number differs from the logged result.
- Nat-20/nat-1 produce a distinct, unmistakable flourish; DC pass/fail verdict
  is legible at a glance and color-correct.
- Pending-roll banner → focused d20 affordance with die/mod/purpose/DC and a
  modifier breakdown.

---

## Phase 4 — Combat UX: initiative, targeting, HP/conditions, action economy

*Theme: combat is the scariest 30 seconds — make it readable and tactical.*

**Goals**
- Turn the fragile, regex-scraped `CombatPanel` into a real combat HUD:
  initiative order, target selection, condition visualization, and clear action
  economy — surfacing the systems already in `lib/game/combat.ts`.

**Key tasks**
- **Harden enemy extraction.** Combat enemies are parsed from narration text via
  a brittle regex (`extractEnemiesFromMessage` in `game-board.tsx`,
  `(AC 12, HP 8/10)`). Move enemy state to a structured tag the parser already
  understands (extend `lib/game/response-parser.ts`) so `components/hud/combat-
  panel.tsx` renders authoritative HP/AC, not scraped numbers. This unblocks
  everything below.
- **Initiative tracker.** `lib/game/combat.ts` has `rollInitiative`,
  `CombatEncounter.currentTurnIndex`, and `round`. Add an initiative rail at the
  top of combat: ordered avatars (party + enemies), active combatant highlighted
  with `.panel-ornate` + `animate-pulse-glow`, round counter. This is the single
  biggest combat-clarity win.
- **Target selection.** Make enemy cards in `CombatPanel` tappable; selecting a
  target pre-fills the action input ("I attack the Goblin Archer with my …") and
  highlights it. Today "Attack!" in `quick-actions.tsx` hardcodes "the nearest
  enemy" — let players choose.
- **Condition visualization (data exists, UI doesn't).** `lib/game/combat.ts`
  defines 14 `CONDITIONS` with effects, and `Player.conditions` is already
  rendered as flat destructive badges in `character-panel.tsx`. Upgrade to
  **iconified condition chips with tooltips** (use `getConditionEffect`) on both
  the player sheet and each combatant in the initiative rail — Prone, Poisoned,
  Stunned, etc., each with a distinct icon and the rules text on hover/tap.
- **Action economy clarity.** `combat.ts` `RoundActions` models action/bonus/
  reaction/movement. Show a small per-turn tracker ("Action ◍ · Bonus ○ ·
  Reaction ◍ · Move 30ft") so players understand what they can still do — this
  is the #1 thing new players don't grok about 5e.
- **HP juice.** `CombatPanel` HP bars jump; animate damage (flash red +
  `animate-shake` on the struck card, count-down the number) and add a
  "Bloodied" state (already computed at ≤50%) with a visual ichor treatment.

**Exit criteria**
- Combat HUD shows authoritative (non-scraped) enemy HP/AC, an initiative order
  with the active combatant highlighted, and a round counter.
- Tapping an enemy selects it and pre-fills the action; conditions render as
  icon chips with rules tooltips on both player and enemies.
- An action-economy tracker is visible during combat; damage animates rather
  than snapping.

---

## Phase 5 — Character sheet & inventory: drag-equip, tooltips, spell management

*Theme: a sheet a spell-scribe would be proud of — and that you can actually act from.*

**Goals**
- Make `components/hud/character-panel.tsx` and `inventory-panel.tsx` feel
  premium and *interactive*, and close the biggest gameplay-to-UX gap: **spell
  slots are displayed but not spendable, and casting is a free-text string.**

**Key tasks**
- **Spendable spell slots.** `character-panel.tsx` renders slot pips from
  `spell_slots`/`spell_slots_max` read-only. The spellbook
  (`components/spellbook.tsx`) casts via `onCastSpell("I cast X!")` — a raw
  string that doesn't decrement a slot in the UI. Wire casting to show **which
  slot level it consumes**, reflect the decrement optimistically, and let the
  player pick an upcast level (the catalog has `upcastEffect`). The server is
  authoritative (`lib/game/spell-slots.ts`); the UI must *feel* like it spent
  the slot. Add a "Rest" affordance surfacing short/long-rest slot recovery
  (rules already in `GAME_RULES.md`).
- **Spellbook from known-spells → prepared/usable.** `Spellbook` already renders
  rich `CanonicalSpell` data (range, components, concentration, damage). Add
  filtering by level/school, a "can I afford a slot for this?" affordance
  (disable cast when no slot of sufficient level), and a concentration indicator
  when a concentration spell is already active.
- **Inventory: equip clarity + tooltips.** `inventory-panel.tsx` already has
  equip toggles, rarity colors, and expandable detail. Add: **item tooltips/
  hover-cards** (reuse `components/ui/hover-card.tsx`) for quick stats without
  expanding; clear **slot-conflict feedback** when equipping (you can't wear two
  chest pieces); an at-a-glance derived-stat readout (the panel already feeds
  `effectiveArmorClass` from `lib/game/inventory.ts` — show "+2 AC from Chain
  Mail" inline). Drag-to-equip is a nice-to-have; tap-to-equip with clear states
  is the must-have on mobile.
- **Re-skin both panels.** Replace plain `Card` shells with `.panel-ornate`,
  use `.eyebrow` for the "Equipped"/"Backpack"/"Ability Scores" labels, and the
  ability-score grid should read like an engraved stat block (gilt numbers,
  hairline dividers via `.divider-ornate`).
- **Dramatize the dying state.** `Player.is_dying` currently shows a tiny
  "Dying" badge. When dying, the whole sheet should go grim — desaturate, a
  pulsing crimson vignette, and a **death-save tracker** (three skull pips
  filling on failure / heart pips on success, per `GAME_RULES.md`). This is a
  signature dramatic moment that's currently a 9px badge.

**Exit criteria**
- Casting a spell shows and optimistically decrements the correct slot level,
  supports upcast selection, and disables when no slot is available; a rest
  action restores slots per the documented rules.
- Inventory has tooltips, slot-conflict feedback, and inline derived-stat
  contributions; equip state is unambiguous on touch.
- Panels use grimoire tokens; the dying state is a full-sheet dramatic
  treatment with a visible death-save tracker.

---

## Phase 6 — World & exploration: map, travel, locations, a lightweight quest log

*Theme: give the adventure a sense of place and forward motion.*

**Goals**
- Polish `components/world-map.tsx` and decide the fate of the removed quest
  systems — surface a **lightweight, AI-driven** quest/objective log that costs
  little and adds a lot of "what do I do next?" clarity.

**Key tasks**
- **Map token + a11y pass.** `world-map.tsx` uses hardcoded
  `emerald/red/amber/blue` and `stone-900` — off-palette from the grimoire
  system and a contrast risk. Re-skin markers and legend to candle-gold /
  crimson / emerald-accent tokens, add `aria-label`s (some exist) and visible
  focus rings, and ensure the 4×4 marker hit-targets meet 44px on touch
  (Phase 8 ties in). The current-location ping (`animate-ping`) is good; keep it.
- **Travel feels like travel.** `handleTravel` in `game-board.tsx` just sends
  "I travel to X". Add a confirm step with a short flavor transition (a
  `.reveal` wipe, "You set out for …") and let the DM's response drive arrival —
  small touch, big immersion.
- **Lightweight quest log (the deliberate decision).** The dormant
  `quests`/`world_state` tables were removed; do **not** resurrect heavy world
  state. Instead, mine the structure we *already maintain*: the rolling
  `story_summary` (maintained in `game-engine-actions.ts`, prompt instructs it
  to "Keep: active quests, named NPCs, unresolved threads"). Add a structured
  `[OBJECTIVE: …]`/`[OBJECTIVE_DONE: …]` tag to `response-parser.ts`, persist a
  small `objectives` JSON on the session, and render a **Quest Log panel** (new
  `components/hud/quest-log.tsx`) listing active/completed objectives with a
  subtle "new objective" toast. This gives players direction without rebuilding
  a world engine.
- **Locations & NPCs surfaced read-only.** Show the current location name in the
  game header (we track `currentLocation`) and a "known NPCs" list derived from
  the summary — no new persistence, just presentation of data the AI already
  tracks.

**Exit criteria**
- Map uses grimoire tokens, passes contrast, and has accessible focus + ≥44px
  touch targets; travel has a confirm + transition.
- An objectives/quest log shows active and completed goals driven by parser
  tags + summary; a new objective surfaces a toast; current location shows in
  the header.

---

## Phase 7 — Audiovisual immersion: scene images, TTS, ambient tone, mature treatment

*Theme: candlelight, a narrator's voice, and art that earns its place.*

**Goals**
- Make `components/scene-image.tsx` and the TTS path
  (`useTTS` in `narration-panel.tsx`) feel intentional, cached, and controllable
   — and give mature mode a distinct, tasteful visual register.

**Key tasks**
- **Cache & place scene art.** `SceneImage` re-`fetch`es `/api/generate-scene`
  on every mount and `unoptimized` `<Image>` with no persistence — regenerating
  art the player already saw, and gating on `event.message.length > 200` inside
  `EventMessage`. Cache generated images per event (keyed on event id) so they
  persist across re-renders and reloads; show a tasteful framed plate
  (`.panel-ornate .corners`) inline at the top of the narration block rather than
  a collapsible footer, with a graceful blur-up placeholder.
- **TTS controls that read as narration, not a media player.** The current
  "Listen/Stop" button (`narration-panel.tsx`) only handles the *latest*
  narration. Add per-narration play controls, an auto-advance "read along"
  toggle (auto-speak each new DM block), voice/speed in settings
  (`settings-panel.tsx` already has the AI-features section), and a clear
  playing indicator on the block being read. Strip bracket tags before speaking
  (already partially done) and pause TTS while a roll is pending.
- **Ambient styling.** Apply `.bg-arcane .grain` to the whole game viewport
  (currently a raw radial-gradient inline in `game-board.tsx`), add a faint
  candle-flicker on the header rule, and consider a subtle vignette that
  intensifies in combat (tie to `inCombat`).
- **Mature-mode visual register.** Today mature mode is a red toggle and a
  server model switch. Give it a distinct, *restrained* treatment: a deeper,
  cooler grain, a small persistent "Mature" sigil in the header, and a content
  re-confirm if the session was started in PG-13 (server still enforces the real
  gate — this is presentation only). Keep it tasteful; no gratuitous chrome.
- **Settings discoverability.** The voice/images/mature toggles live in three
  places (onboarding, `settings-panel.tsx`, sidebar button). Consolidate to the
  settings sheet as the source of truth (it reads `useGameSettings`) and make
  the sidebar/drawer buttons deep-link to it.

**Exit criteria**
- Scene images persist per event (no regeneration on remount/reload), render in
  a framed plate with blur-up, and never block the text.
- Per-narration TTS with read-along auto-advance and voice/speed settings; TTS
  pauses for pending rolls.
- Game viewport uses `.bg-arcane`/`.grain`; mature mode has a distinct,
  restrained visual treatment and a single canonical settings surface.

---

## Phase 8 — Mobile-first polish: bottom-nav/drawer, touch targets, landscape, perf

*Theme: most sessions are phone sessions — make the thumb-zone sing.*

**Goals**
- Refine the existing mobile pattern (`MobileDrawerContent`, the bottom `Sheet`,
  `game-header.tsx`) into a confident, fast, one-handed experience.

**Key tasks**
- **Fix the brittle mobile sheet trigger.** The mobile tool `Sheet` in
  `game-board.tsx` opens via `typeof window !== "undefined" && window.innerWidth
  < 768` evaluated at render — it won't react to resize/rotation and can desync
  with the desktop aside. Drive both off a single `useMediaQuery`/`use-mobile`
  hook (one already exists at `components/ui/use-mobile.tsx`) so the right
  surface is chosen reactively.
- **Touch targets & thumb reach.** Audit for ≥44px: the world-map markers (16px
  today), the inventory equip buttons (`h-5`), and the dice-type grid. The
  action input + Send sit at the bottom (good); ensure the quick-action rail and
  the roll affordance are reachable one-handed. The mobile drawer tabs are 44px
  (good).
- **Landscape & keyboard.** On landscape phones the `h-[75dvh]`/`h-[80dvh]`
  drawers eat the screen; cap them and make the narration log the priority
  surface. Ensure the on-screen keyboard doesn't cover the input (use
  `dvh`/`interactive-widget` viewport handling; the input is already in a
  `border-t` footer — verify it stays visible above the keyboard).
- **Performance.** `game-board.tsx` reloads all game data on every SSE event and
  every 30s backstop; `NarrationPanel` re-renders the full list. Memoize
  `EventMessage`, key stably, and structurally diff event merges so long logs
  don't jank on mobile. Lazy-load heavy tool panels (`WorldMap`, `Spellbook`,
  `SceneImage`) via dynamic import so they don't ship in the initial game bundle.
- **Re-skin mobile chrome.** The bottom drawer and tool sheet use generic
  borders; bring `.panel-ornate`/`.divider-ornate` to the drawer handle and tab
  bar for cohesion.

**Exit criteria**
- Mobile/desktop surface selection is reactive to rotation/resize (no
  `innerWidth`-at-render); all interactive targets ≥44px.
- Landscape and software-keyboard layouts keep the narration log and input
  usable; drawers don't exceed the viewport.
- Tool panels are code-split; narration list is memoized — no dropped frames
  scrolling a 100-event log on a mid-range phone.

---

## Phase 9 — Accessibility & comfort: contrast, motion, scaling, screen readers, pacing

*Theme: playable and comfortable for everyone, all night.*

**Goals**
- Bring the game view to the same a11y bar the auth/pricing pages target in
  `docs/IMPROVEMENT_PLAN.md` Phase 8, and add comfort controls for long sessions.

**Key tasks**
- **Contrast & color independence.** Audit the chart-color accents
  (`chart-3/5`) used for dice/spell/ice semantics and the off-palette
  `world-map.tsx` colors against WCAG AA on the warm-black background. Never
  encode success/fail by color alone — the dice DC chip and HP states must carry
  an icon/label too (mostly do; verify Bloodied/Pass/Fail).
- **Reduced motion everywhere.** `globals.css` already disables `.reveal` and
  panel-hover under `prefers-reduced-motion`. Extend the contract to the new
  Phase 2 streaming typewriter, Phase 3 dice tumble/`animate-shake`, Phase 4 HP
  shake, and combat vignette — all must degrade to instant/static.
- **Font scaling & a "comfortable reading" mode.** Pinch-zoom is correctly left
  enabled in `app/layout.tsx` (good). Add an in-settings narrative text-size
  control (S/M/L) and a serif/sans toggle (some readers find long serif blocks
  tiring) applied to `formatNarration` output; respect it via a CSS var.
- **Screen-reader flows.** The narration log should be an `aria-live="polite"`
  region so new DM text is announced; the pending-roll banner should announce;
  icon-only buttons need labels (many have `aria-label`; sweep the dice grid,
  scene-image controls, and map markers). Manage focus when drawers/sheets/the
  level-up and age-verification modals open and close (focus trap + return).
- **Content pacing & comfort.** Add a "reduce intensity" comfort toggle distinct
  from mature mode (pacing/quiet scenes), a session-length nudge ("you've played
  90 minutes — save & rest?"), and ensure the mature-mode age gate is reachable
  and operable by keyboard/SR.

**Exit criteria**
- Lighthouse a11y ≥ 95 on the game route, lobby, and creator; axe-core shows no
  serious violations.
- Every animation added in Phases 2–4 respects `prefers-reduced-motion`;
  success/fail never relies on color alone.
- Narration is an announced live region; all icon buttons are labeled; modals
  trap and restore focus; in-settings text-size/serif controls work.

---

## Phase 10 — Empty/loading/error states, micro-interactions & retention/delight

*Theme: the last 10% that makes people come back and tell a friend.*

**Goals**
- Replace blank/utilitarian states with in-world ones, and add the retention
  loop: recaps, progression celebration, and shareable logs.

**Key tasks**
- **In-world empty/loading/error states.** The init skeleton in `game-board.tsx`
  is decent; extend the treatment: NarrationPanel's empty state ("Your adventure
  awaits…") should be a framed `.panel-ornate` invitation; quota/party/inventory
  empties get flavor copy; the error toasts already have good in-character lines
  ("The Dungeon Master is catching their breath") — make the inline error band
  match the grimoire skin and offer a one-tap retry that re-sends the captured
  action (the action is already restored to the input on failure).
- **Micro-interactions.** Equip/unequip, slot spend, gold gain, item pickup, and
  level-up should each get a small, tasteful flourish (a gilt sparkle on
  `[GOLD_GAINED]`, a chime-less pop on item pickup). Reuse `animate-pulse-glow`/
  `.reveal`; keep them sub-300ms and reduced-motion-safe.
- **Redeem the Level-Up modal.** `components/level-up-modal.tsx` is off-palette
  (amber-900/blue-500/purple-500 gradients, emoji confetti) — re-skin to the
  grimoire (gilt frame, `.corners`, `.text-gilt` "LEVEL UP", crimson/emerald/
  arcane accents from the token set) so the game's biggest celebration matches
  the brand. Add an entrance flourish and make the ability-score-improvement
  choice interactive when the level grants one (it's currently descriptive text).
- **"Previously on…" recaps (uses the rolling `story_summary`).** On resuming a
  session (the lobby resume cards / auto-resume in `game-board.tsx`), show a
  cinematic recap card built from `session.story_summary` — "Previously in
  [session name]…" with the active objectives (Phase 6) and party status. This
  is the single strongest retention lever and it's nearly free: the summary is
  already maintained server-side.
- **Session recap on save & exit.** When `handleSaveAndExit` runs, show a short
  "this session" card (XP gained, foes bested, gold found, an objective
  completed) before returning to the lobby — closure that makes the next session
  feel earned.
- **Shareable adventure log.** A read-only, beautifully typeset export of the
  session's narration (drop-caps, chapter breaks from summary boundaries) as a
  shareable page/image — the grimoire aesthetic is tailor-made for screenshots.
- **Lobby resume polish.** The lobby already surfaces resume cards; give each a
  one-line `story_summary` teaser, last-played time, and party avatars so
  returning players feel pulled back in.

**Exit criteria**
- No blank/un-skinned empty, loading, or error surface remains in the game
  flow; failed turns offer one-tap retry of the captured action.
- Level-up modal is on-brand with an interactive ASI choice where applicable;
  gold/item/equip/level micro-interactions are present and reduced-motion-safe.
- Resuming a session shows a "previously on…" recap from `story_summary`;
  save & exit shows a session recap; a shareable adventure log exists.

---

## Cross-cutting notes

**Design principles**
- **Grimoire-first.** If a surface uses a bare shadcn `Card` on `bg-card/50`,
  it's a bug. The tokens (`.panel-ornate`, `.btn-ember`, `.btn-rune`,
  `.eyebrow`, `.text-gilt`, `.divider-ornate`, `.reveal`, `.bg-arcane`,
  `.grain`, `.corners`) and the gold/crimson/emerald `oklch` variables are the
  vocabulary — extend them, don't reach for off-palette Tailwind colors
  (`amber-500`, `stone-900`, `blue-500`) the way `world-map.tsx`,
  `level-up-modal.tsx`, and `character-creator.tsx` currently do.
- **The text is the hero.** Narration typography and pacing outrank every other
  pixel. When in doubt, give the DM's words more room and more reverence.
- **Server stays authoritative; the UI sells the feeling.** Dice, slots, HP,
  conditions, and turns are decided server-side (`lib/game/*`). The UX job is to
  *dramatize* those truths (optimistic, then reconciled) — never to fake state
  the server will contradict.
- **Motion with consequence, never decoration.** Use the existing weighted ease
  and `animate-*` keyframes; everything degrades under reduced-motion.

**Reuse vs rebuild**
- **Reuse:** the decomposed `GameBoard` container/presentational split,
  `useGameEvents` SSE, `useGameData`, `useTTS`, `lib/game/skills|combat|spell-
  slots|inventory|progression`, the rolling `story_summary` infra, the shadcn
  primitives (`hover-card`, `tooltip`, `use-mobile`, `sonner`).
- **Rebuild/consolidate:** the two onboarding/creation funnels → one (Phase 1);
  the two dice UIs → one authoritative animated path (Phase 3); enemy state from
  regex-scraping → structured parser tags (Phase 4); the three scattered
  settings surfaces → one canonical sheet (Phase 7); the mobile `innerWidth`-at-
  render switch → a reactive hook (Phase 8).
- **Don't rebuild:** world/quest persistence as heavy state — drive direction
  from the summary + parser tags instead (Phase 6). This keeps AI cost flat.

**Sequencing & dependencies**
- Fold a small **Phase 0** into Phase 1: a shared grimoire component kit
  (`PanelOrnate`, `GiltHeading`, `EmberButton`, `Eyebrow`, `OrnateDivider`,
  `Reveal`) so every later phase re-skins by composition, not copy-paste.
- Phase 3's dice rework and Phase 4's combat HUD both depend on the structured
  parser tags — land the parser extensions early.
- Phase 6's quest log and Phase 10's recaps both consume `story_summary` +
  objective tags — build the `[OBJECTIVE]` tag once (Phase 6), reuse in Phase 10.
- Phase 2 (streaming) touches the server action; coordinate with whoever owns
  `game-engine-actions.ts` to expose a streamed DM path without breaking the
  optimistic-echo flow.

**Risks**
- **Streaming regressions.** Moving DM turns to `streamText` (Phase 2) risks the
  optimistic-echo dedupe and the roll-detection effects in `game-board.tsx`
  (which key off completed `events`). Gate behind a flag and keep the
  non-streamed path as fallback.
- **Two-dice reconciliation (Phase 3)** is the trickiest UX change — the
  animation must *always* land on the server value, including on error/timeout.
  Define the failure animation (no result → graceful "the die rolls away…")
  explicitly.
- **AI cost creep.** Scene-image caching (Phase 7) and objective tags (Phase 6)
  must not increase per-turn AI calls; reuse the existing summary/utility-model
  budget. Don't auto-generate images on every block.
- **Token bloat.** Each per-token streamed render and each animated dice frame
  must be reduced-motion-safe and mobile-perf-checked (Phase 8) — verify on a
  mid-range Android before shipping.
- **Scope discipline.** This plan is UX/gameplay-feel only. Anything touching
  auth, billing, quotas, or data integrity belongs in `IMPROVEMENT_PLAN.md`;
  resist bundling it here.
