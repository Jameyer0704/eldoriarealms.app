# Eldoria platform overhaul plan

Status: planning only. Audited `main` at `c04c123` (2026-12-09). Prod
(`v0-dungeons-and-dragons-game-silk.vercel.app`) loads the onboarding screen on desktop
and mobile; no game was started there, because that would write guest data and spend AI
turns on the owner's account. Out of scope: xAI-to-OpenRouter failover, which another
agent is building in `lib/ai/provider.ts`. Nothing here should touch provider selection.

## 1. Bugs and root causes

### 1.1 Duplicate chat messages (Phase 1)

The turn flow is: `components/game-board.tsx` `streamTurn` (L304-334) POSTs to
`app/api/dm/stream/route.ts`, which calls `processPlayerAction` in
`app/actions/game-engine-actions.ts`. In parallel, `hooks/useGameEvents.ts` (SSE) and a
poll (game-board L186-191) call `loadGameData` (`hooks/useGameData.ts` L36-75), which
merges server rows by id. Four separate defects can show a message twice.

1. **The optimistic echo coexists with the real player action (main cause).** The server
   writes the `player_action` row *before* the model call (game-engine-actions L692-694).
   The SSE loop (`app/api/game/[sessionId]/events/route.ts` L85-109, 2 s tick) delivers
   it, and `onEvent` (game-board L177) reloads events, so the feed now holds the real
   row. But `displayEvents` (L452-465) keeps appending the `optimistic-pending` echo until
   `setOptimisticAction(null)` at L324, which runs only after the whole stream body
   closes. Result: the player's line shows twice for the full narration time.
   Fix: drop the echo as soon as `events` contains a `player_action` from this player
   newer than the send. Better still, give each turn a client `turnId`, send it to the
   server, store it on the row, and reconcile on `turnId`.
2. **The streaming bubble coexists with the saved narration.** `onNarrationReady` fires
   at L755, right after the narration insert, and the client's `onReady` sets
   `isSending=false` (L319-322). The stream stays open while the server applies XP, HP,
   items, and turn advance (L757-1101). During that window SSE delivers the saved
   narration, but `streamingNarration` is still set. The cleanup effect at L270-278
   bails because `isSending` is already false, so both bubbles render (narration-panel
   L129-163) until `loadGameData` at L325 resolves. Fix: clear `streamingNarration` in
   the same state update that adds a narration newer than the baseline, whatever
   `isSending` is. Even better: have the server's `done` frame carry the saved
   `eventId` and the client swap the bubble for that row in one step.
3. **The opening narration is not idempotent.** `ensureGameStoryInitialized`
   (L1109-1202) checks for a narration row, waits up to 25 s on the model, then inserts.
   A reload, a second tab, or a second party member opening during that wait passes the
   same check, which produces two openings. The `initAttempted` ref (game-board L122,
   L150-168) only guards one mounted instance. In dev, StrictMode double-invokes the
   effect, but the ref survives that, so StrictMode is *not* the prod cause. Fix: take a
   claim before generating, either `UPDATE game_sessions SET story_started_at=now()
   WHERE id=$1 AND story_started_at IS NULL RETURNING` or    `pg_advisory_xact_lock`, plus a
   unique partial index on a new `is_opening` flag.
4. **Double submit.** The send guard reads the `isSending` *state* (L356). Two Enter
   presses, or Enter plus a tap on a quick action, in the same frame both see `false` and
   post two turns, which saves two actions and two narrations. Fix: a `sendingRef` lock
   set synchronously, plus a server-side idempotency key (`turnId`, see item 1) with a
   unique index on `(session_id, client_turn_id)`.

Not a cause: React keys. Rows use `event.id` (narration-panel L136) and
`mergeEventsById` (`lib/game/events.ts` L3-12) dedupes correctly, so the duplicates come
from the two sources (optimistic or streaming plus server), not from the merge.

### 1.2 Other bugs

- **The SSE connection is rebuilt on every render.** `connect` depends on
  `onEvent`/`onSync` (useGameEvents L122), and game-board passes inline arrows (L177-181),
  so every render tears down the EventSource and opens a new one. Each new stream
  restarts at `lastTimestamp = new Date(0)` (events route L48) and replays the session's
  first 50 events (L89-95). Each replayed event calls `loadGameData` (4 server actions),
  which re-renders, which reconnects again. This loop drives the "flicker", the server
  load, and part of the SSE cost. Fix: keep callbacks in refs inside the hook, and pass
  a `since` cursor in the URL so a reconnect never replays.
- **Auto-scroll does nothing.** `scrollRef` is forwarded to the Radix `ScrollArea`
  *root* (narration-panel L96; `components/ui/scroll-area.tsx` L14-24), but the element
  that scrolls is the Viewport, so `scrollTop =` at game-board L194-198 has no effect.
- **The level-up modal comes back.** The effect at L224-233 looks for the latest
  `system` event containing "reached Level". Every `events` change (each poll creates a
  new array) re-opens the modal until another system event arrives.
- **Combat triggers falsely.** L202-221 flips `inCombat` whenever any of the last 5
  events mentions "attack" or "combat", so ordinary prose lights up the combat badge and
  panel. Enemies are regex-scraped from prose (L823-836). Combat state belongs on the
  server.
- **Raw roll lines in the story.** `🎲 ROLL: d20+3 for ...` shows as plain prose, because
  `formatNarration` (narration-panel L358-393) has no case for it. It should become a
  styled roll prompt.
- **The mobile tool sheet checks `window.innerWidth` during render** (game-board L774).
  It doesn't react to resize or rotation and risks hydration mismatches. Use
  `useMediaQuery`.
- **Scene art is not persisted** (`components/scene-image.tsx` L25-58). It is lost on
  reload, re-billed when regenerated, and the button appears on every narration over 200
  characters (narration-panel L299).
- **Cursor precision.** The client cursor is a millisecond ISO string
  (`lib/game/events.ts` L14-16), while Postgres `timestamp` stores microseconds, so
  `created_at > cursor` (game-engine-actions L132-146) re-fetches the last row on every
  poll. This is harmless after the merge but wasted work. Use a monotonic `seq bigint`
  column.
- **Body font: needs checking.** `--font-sans` names `"Crimson Text"` literally
  (`app/globals.css` L107) instead of `var(--font-crimson)`. On prod, every Crimson Text
  face reported `unloaded`, so body copy may be falling back to Georgia.

## 2. Storytelling

Today `callDungeonMasterAI` (L230-504) sends a single 430-line system prompt plus one
user turn. The context is the last **6** events, each cut to 320 characters, 1600
characters in total (L241-249, L276-281), plus the summary cut to **700** characters
(L282), even though the summarizer writes up to about 350 words and stores 4000
characters (L536-549). No temperature is set, and output is capped at 600 tokens
(L458). The model barely sees what it just wrote, which explains the repetition,
forgotten NPCs, and flat continuity.

- **Context assembly.** Move it to a new `lib/ai/dm-context.ts`. The prompt goes in this
  order: stable rules (cacheable prefix), then world and campaign bible, then a
  structured memory block, then real chat messages (`messages: [...]`, with DM turns as
  `assistant`) for the last 10-14 exchanges at full length, about 3k tokens, then the
  current action. Drop the current action from history; today it appears twice,
  because it is inserted before history is read.
- **Memory.** Replace the single prose summary with structured state in
  `game_sessions.memory jsonb`: `threads[]` (open quests, each with stakes),
  `npcs[]` (name, role, voice tag, disposition toward the party, last seen),
  `facts[]` (promises, debts, injuries, things the world now knows), `places[]`, and a
  `scene` object (where, who's present, time, tension 1-5). Update it after each turn
  with a cheap JSON-schema call (`generateObject`), off the critical path like today
  (L1080). Keep a prose "chapter summary" every 20 events for long arcs. Show the
  memory block in full; never slice JSON mid-object.
- **Pacing.** Give each scene a `tension` value and a beat target (quiet, then rising,
  then a crisis, then fallout) in the scene object. Tell the model the current beat, and
  have it end every reply on a decision point. Set length by beat: 80-150 words for quick
  exchanges, 200-300 for scene openers. Raise `maxOutputTokens` to about 900 so prose
  isn't cut off mid-sentence.
- **NPC voice.** Each NPC record carries a two-to-four-word voice tag ("clipped, dry,
  ex-soldier") and a want. Tell the model to keep each NPC to their voice, give every
  named NPC a want that may conflict with the party, and never let NPCs simply agree.
- **Consequences.** `facts[]` and dispositions persist, and the prompt requires each
  reply to reference at least one prior fact when it applies. Failed rolls must change
  the situation ("fail forward"); they must never mean "nothing happens."
- **Player agency.** Never narrate the PC's feelings, words, or decisions. Offer 2-3
  options as an optional hint line, and always accept free-form actions. End on "What do
  you do?" only when no options are given.
- **Dice integration.** Keep the server-authoritative roll (`resolvePendingRoll`,
  L1212+). Add a structured `[ROLL: skill, dc, reason]` tag parsed like the other tags,
  replacing the free-text emoji line, so the UI can render a roll card and the parser
  stops depending on prose (`lib/game/roll-request.ts`). Tell the DM the margin of
  success or failure and the natural 1 or 20, not just pass or fail, so outcomes scale.
- **Avoiding repetition.** Keep a rolling list of the last ~30 distinctive phrases and
  openers (first sentence of each DM turn) in memory, with the instruction "don't reuse
  these openings or images." Set temperature to about 0.85 with a light frequency
  penalty if the provider supports it. Ban stock phrases ("a shiver runs down your
  spine", "little did you know") in the style guide.
- **Opening scene.** The mature-mode opener forces "a steamy romance novel" (L1163-1166),
  whatever the character. Instead, use one opener template, with mature mode only
  widening what is *allowed*. Generate a 3-line campaign hook (threat, patron, secret)
  into memory first, so the story has a spine.
- **Content modes.** `buildContentGuidelines` stays the single source of PG-13 and 21+
  rules, and also feeds the memory updater and summarizer prompts.
- **Evals.** Write 15 fixture campaigns in `tests/ai/narration/` (repetition, NPC
  recall, agency, roll tag) scored by a rubric model, run before prompt merges.

## 3. Visual and UX overhaul

**Direction: "Illuminated manuscript at night."** The story is a book being written,
not a chat log. Keep the existing warm ink-black and candle-gold tokens, but commit to
them: one dark theme, and delete the contradictory `.dark` block (globals.css L76+),
which uses a cold 240-degree hue.

- **Layout.** On desktop, a centered reading column (max 68ch) with a slim left rail for
  the character (portrait, HP/AC ring, conditions) and a right tool drawer that
  overlays instead of shrinking the story. Remove the Card-in-Card "Adventure Log"
  chrome (game-board L577-589) and the "N events" badge.
- **Typography.** Crimson Text (properly wired) at 19/32 for narration, Cinzel only for
  scene titles and NPC names, with a drop cap on each scene opener. Player actions are
  right-aligned italic small caps with no box. Dialogue in quotes gets a subtle gold
  tint (already in `formatInline`), with NPC names in bold small caps.
- **Story presentation.** Group each turn into a "beat" (action, roll card, narration,
  system chips). Roll card: animated d20 with the total, DC, and a pass/fail ribbon, and
  natural 20/1 flourishes. System events (loot, XP, HP) become inline chips under the
  narration instead of separate rows. Scene art appears as a full-bleed header image on
  scene changes only, persisted and generated automatically when images are enabled.
- **Streaming.** Render the streaming text inside the *same* element that the saved row
  later occupies (keyed by `turnId`), so there is no unmount or fade-in jump. Show a soft
  blinking quill caret while streaming, and smooth tokens with a 30 ms
  requestAnimationFrame buffer.
- **Input.** A multi-line composer (auto-grow, Shift+Enter for a new line) with 2-3
  contextual suggestion chips from the DM's option hints, replacing the static
  `QuickActions` row. Disable the composer during a pending roll, with an inline "Roll
  d20+5 (DC 15)" button right in the composer instead of a pulsing red banner
  (L530-557).
- **Mobile.** A single column with a sticky composer above the safe area
  (`env(safe-area-inset-bottom)`), and a bottom tab bar (Story, Character, Bag, Map)
  replacing the drawer-plus-sheet combination. Use 44 px touch targets, `100dvh`, and
  keep the composer visible when the keyboard opens (`visualViewport`).
- **Loading states.** For the opening scene, an illustrated "the DM is setting the
  stage" page with the campaign hook typing in; drop the three-skeleton stack. For turns,
  show the caret inside the beat, never a separate "weaving" card. Errors appear inline
  on the failed beat with a Retry button. Reconnecting SSE shows a small top pill, not
  an error.
- **Motion.** Respect `prefers-reduced-motion`, and animate only the newest beat.

## 4. Performance and reliability quick wins

1. Stable SSE callbacks plus a `since` cursor (section 1.2). This is the biggest single
   cut in function time and database queries.
2. The SSE route polls the database every 2 s per client, 60 s at a time (events route
   L10, L154). Hold the poll at 2 s only while a turn is in flight and 10 s otherwise. Moving
   to `LISTEN/NOTIFY` later needs Neon's WebSocket `Pool`, because the HTTP driver
   can't listen. Add `seq bigint` with an index on `(session_id, seq)`.
3. `loadGameData` fetches player, party, events, and inventory on every event. Split it:
   events refresh on `event` frames, and player/party/inventory refresh only on `sync`
   frames, or after a turn's `done`, which can carry a state diff.
4. `addGameEvent` calls `revalidatePath` on every insert (game-engine-actions L165), up
   to about 8 times a turn, even though the page reads data on the client. Remove it
   from the hot path and revalidate once per turn if at all.
5. `processPlayerAction` issues about 15 sequential queries after narration. Batch the
   state changes into one transaction and one `UPDATE players`, so `done` and the closing
   of the stream happen close together.
6. Single-flight `loadGameData`: drop overlapping calls and coalesce SSE bursts with a
   ~150 ms debounce.
7. Persist scene images to Vercel Blob, keyed by event id.
8. Sentry: tag `dm_stream_interrupted` and `dm_unavailable` with `turnId`, and add a
   client breadcrumb when a duplicate is reconciled so the Phase 1 fix is measurable.

## 5. Phased build plan (one PR each)

### Phase 1: Turn integrity (duplicates, scroll, SSE loop)

Scope: sections 1.1 items 1-4 and 1.2 (SSE rebuild, auto-scroll, level-up re-open,
`window.innerWidth`), plus quick wins 1, 4, and 6. Add `client_turn_id` and `seq`
columns in one migration in `scripts/`, and a `story_started_at` claim.
Acceptance:
- A Vitest test for the reconcile logic: optimistic, streaming, then server rows in any
  arrival order yield exactly one action and one narration per turn.
- A Playwright e2e test (mocked DM stream) that sends 5 turns, including a rapid double
  Enter, asserts exactly 5 actions and 5 narrations with no transient duplicates
  (checking the DOM every 50 ms), and asserts the feed is scrolled to the bottom.
- Opening two tabs on a new session concurrently yields one opening narration.
- In dev, the network panel shows exactly one EventSource for the whole session, and a
  reconnect replays zero events.
- The level-up modal appears once per level.

### Phase 2: Storyteller v2

Scope: section 2. Add `lib/ai/dm-context.ts`, structured memory (`memory jsonb`), a
messages-based prompt, the structured roll tag, an anti-repetition list, and the opener
rewrite. Don't touch provider routing.
Acceptance:
- On the eval fixtures, NPC recall after 20 turns is at least 80%, repeated openers in 10
  consecutive turns is at most 1, and the PC speaks for themselves in 0 of 50 sampled
  turns.
- The prompt token count is logged per turn and stays under 6k at turn 100.
- Existing parser and dice tests pass. The new roll tag is parsed, with the legacy emoji
  line still accepted for old rows.
- Mature and standard guideline tests are unchanged and still pass.

### Phase 3: Manuscript UI and mobile

Scope: section 3. Beats, roll card, system chips, composer with suggestion chips,
mobile tab bar, the font fix, theme cleanup, and the loading and error states.
Acceptance:
- Lighthouse mobile accessibility score of at least 95, with no horizontal scroll at
  360 px.
- The composer stays visible with the keyboard open (iOS Safari and Android Chrome
  emulation in Playwright).
- The streaming-to-saved swap causes no layout shift, with a CLS of 0 for the newest beat.
- Screenshots (desktop 1366, mobile 390) are attached to the PR.
- `prefers-reduced-motion` disables the dice and caret animations.

### Phase 4: Server-side game state and reliability

Scope: move combat and enemy state onto the server (replacing the regex at L202-221
and L823-836), persist scene art to Blob and show it on scene change, batch the
post-narration writes into one transaction, cut SSE polling (quick wins 2, 3, 5, 7),
and add Sentry turn tagging.
Acceptance:
- The combat UI appears only when the server has an encounter row.
- p95 time from `done` to stream close is under 300 ms.
- Database queries per idle minute per connected client drop by at least 70%, measured
  in the Neon dashboard.
- A scene image survives a reload without regenerating.
