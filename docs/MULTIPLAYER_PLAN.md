# Eldoria — Multiplayer Rework: 10-Phase Plan

Date: 2026-06-15
Scope: a full rework of multiplayer (lobby → invites → turn engine → realtime transport → party social → lifecycle → spectators → moderation → scale/cost). Companion to `docs/IMPROVEMENT_PLAN.md` (whose Phase 7 sketched "real-time multiplayer" at a high level); this document supersedes and expands that phase into a concrete, file-level program of work.

## How to read this

Multiplayer today is the thin slice that survived the stability overhaul: it *works for two friends* and nothing more. Concretely, what exists right now is:

- **Join:** `joinGameSession` (open by uuid), `joinGameSessionWithInvite` (token from `session_invites`), `joinGameSessionEmpty` (the `/join/[id]` flow). An `invite_only` boolean (migration 016) blocks open join-by-uuid. There is **no lobby browse, no public listing, no join-request/approval, no kick/ban.**
- **Turn order:** a single pointer `game_sessions.current_turn_player_id` (migration 014) that advances in **`players.created_at` (join) order** inside `processPlayerAction` (`game-engine-actions.ts:1126`). First actor claims the turn via a conditional `UPDATE ... WHERE current_turn_player_id IS NULL`. There is **no initiative order, no AFK/skip, no ready-check, no simultaneous mode, no rounds.**
- **Realtime:** SSE at `app/api/game/[sessionId]/events/route.ts` re-queries `game_events` + a session/player snapshot **every 2s** with a change-only hash gate, plus a 30s ping. The client (`useGameEvents` + `useGameData`) reconnects with backoff but the board *also* slow-polls (`game-board.tsx:184`) as a backstop. There is **no presence, no typing indicator, no per-connection heartbeat table, no "who is online."**
- **Shared state:** every mutation is per-player (HP, gold, inventory, XP all live on the `players` row). There is **no shared party gold/inventory, no conflict resolution beyond the turn pointer and the unique `(session_id, user_id)` index.**
- **Lifecycle:** owner-only pause/resume; owner leaving **hard-deletes the whole campaign** (`leaveGameSession`, FK cascade from migration 013). There is **no host migration, no reconnection grace, no spectators, no async play.**
- **Quota:** each acting user is metered individually — `checkAiQuota(userId)` counts `ai_audit_log.kind='turn'` rows for that user (`game-engine-actions.ts:711`). In a shared campaign this means **whoever happens to take a turn pays for it**, which is neither fair nor predictable (see the cross-cutting "Quota economics" note — this is the single most important product decision in the plan).

Phases are ordered by **dependency and risk**, not by glamour. Transport reliability (Phase 1) and a real turn engine (Phase 2) are the foundation everything else sits on; presence (Phase 3) unlocks the social and lifecycle work; the quota/economics decision (Phase 9) is called out early in cross-cutting notes because it changes pricing and must be decided before Phase 9 ships. Each phase has a one-line **Theme**, **Goals**, **Key tasks** (file/table/function-level), and **Exit criteria**.

**Next free migration number is `018`.** New migrations are numbered sequentially from there and registered in `schema_migrations` exactly like the existing ones (see `scripts/014_turn_queue.sql` for the pattern). The statement splitter in `scripts/apply-sql-migration.mjs` does not support `DO`/dollar-quoted blocks — keep migrations to plain statements (per the note at the top of `013_data_integrity.sql`).

**What "done" looks like:** four strangers can browse a public lobby, request to join a campaign, get approved, take initiative-ordered turns with sub-second propagation and live presence/typing, survive a disconnect-and-rejoin without breaking the turn queue, watch the host hand off ownership when they leave, and the party's AI turns are billed against a single predictable budget rather than whoever clicked last.

---

## Phase 1 — Realtime transport hardening (SSE reliability, heartbeat, change-driven push)

**Theme:** make the stream trustworthy before building anything on top of it.

**Goals:** Replace the 2s full-resync polling loop inside the SSE route with an event-driven, low-cost stream; add a real per-connection heartbeat so presence (Phase 3) and AFK (Phase 2) have ground truth; remove the client's redundant slow-poll backstop once the stream is proven.

**Key tasks:**
- **Stop re-querying everything every 2s.** `app/api/game/[sessionId]/events/route.ts` currently runs `checkForUpdates` on a 2s `setInterval`, re-selecting `game_events` *and* all `players` *and* the session row each tick (×N connections × every session = the dominant DB load). Introduce a lightweight notify mechanism so the loop only does work when there is something new:
  - Short term: keep a single timer but split cadences — events query every 1s, the session/player *sync* snapshot every 3–5s (it changes far less often), preserving the existing `lastSyncHash` change-gate.
  - Target: a Postgres `LISTEN/NOTIFY` channel `game_session_<id>` fired by a trigger on `game_events` insert and on `game_sessions`/`players` update, so the SSE handler reacts to a NOTIFY instead of polling. Note Neon serverless pooling caveats — a dedicated non-pooled `pg` connection per stream is needed for `LISTEN`; document the connection-count budget (Phase 10 revisits cost). If `LISTEN` is impractical on the deployment, fall back to a per-session in-memory event bus keyed by `sessionId` within the Node runtime (acceptable because `runtime = "nodejs"` and `maxDuration = 60`, but does not survive multi-instance fan-out — flagged as a Phase 10 scale item).
- **Per-connection heartbeat → presence table.** Add migration `018_presence.sql` introducing `session_presence` (see schema below). On SSE `start`, upsert a presence row (`status='online'`, `last_seen_at=now()`, `connection_id`=random); on each ping tick refresh `last_seen_at`; on `abort`/`cancel` mark `status='offline'`. This is the substrate Phase 3 renders and Phase 2 reads for AFK.
- **Server→client cursor correctness.** The SSE cursor is `lastTimestamp` by `created_at`; two events in the same millisecond can be skipped. Switch the cursor to a monotonic `(created_at, id)` tuple or add a `seq bigserial` column to `game_events` (migration 018) and cursor on that — also fixes `getGameEventsSince` in `game-engine-actions.ts` which has the same millisecond-collision bug.
- **Reconnection resume token.** `useGameEvents` reconnects but re-requests from `new Date(0)` semantics on the server (client has no resume cursor). Pass `?since=<seq>` from the client's last-seen event id so reconnects don't replay the whole log; server validates and streams only newer rows.
- **Heartbeat → client.** The 30s server ping is fine, but the client never times out a *silent* stream (proxy buffering). Add a client-side watchdog in `useGameEvents`: if no message (incl. ping) arrives within ~45s, force `reconnect()`.
- **Retire the redundant client poll.** Once NOTIFY/bus push is in, delete the 5s/30s `setInterval` backstop in `game-board.tsx:184` (or gate it behind a `NEXT_PUBLIC_SSE_FALLBACK` flag for one release), since it doubles DB read load.

**New migration `018_presence.sql`:**
- `ALTER TABLE game_events ADD COLUMN seq bigserial;` + index `(session_id, seq)`.
- `CREATE TABLE session_presence (session_id uuid REFERENCES game_sessions(id) ON DELETE CASCADE, player_id uuid REFERENCES players(id) ON DELETE CASCADE, user_id text REFERENCES "user"(id) ON DELETE CASCADE, connection_id text, status varchar(20) NOT NULL DEFAULT 'online', is_typing boolean NOT NULL DEFAULT false, last_seen_at timestamp NOT NULL DEFAULT now(), PRIMARY KEY (session_id, player_id));` + index `(session_id, last_seen_at)`.

**Exit criteria:** With 4 connected browsers, the events route issues **zero DB queries when nothing changes** (verified by query log); a new event propagates in <1s; killing and restarting a tab resumes from the resume cursor with no duplicate or missing events; `session_presence.last_seen_at` advances while connected and stops within one ping interval of disconnect.

---

## Phase 2 — A real turn engine (initiative order, rounds, ready-checks, skip/AFK, modes)

**Theme:** replace the single join-order pointer with a fair, rules-aware turn engine.

**Goals:** Derive turn order from D&D initiative; support turn-based and simultaneous (exploration) modes; add ready-checks, manual skip, and automatic AFK pass; keep the existing server-authoritative claim semantics and concurrency guarantees.

**Key tasks:**
- **Initiative-ordered turn order.** `lib/game/combat.ts` already has `rollInitiative(dexMod)` (crypto RNG). Add a `turn_order` table or — simpler and migration-light — a `turn_index integer` + `initiative integer` column on `players` (migration 019), populated on `startGame` (`game-actions.ts:577`) by rolling initiative for every player and sorting desc (ties broken by DEX then by `created_at`). Replace the `orderBy(players.created_at)` advance logic in `processPlayerAction` (`game-engine-actions.ts:1127`) and in `advanceTurn` (`game-actions.ts:654`) with an order driven by `turn_index`.
- **Round + mode state.** Add to `game_sessions` (migration 019): `turn_mode varchar(20) NOT NULL DEFAULT 'turn_based'` (`'turn_based' | 'simultaneous'`), `round integer NOT NULL DEFAULT 0`, `turn_started_at timestamp`, `turn_deadline_at timestamp`. In `'simultaneous'` mode (free-roam exploration, no active combat), drop the `NOT_YOUR_TURN` gate in `processPlayerAction` (`:679`) and let any player act; the engine flips to `'turn_based'` when combat is detected (the DM already emits combat cues — surface a `[COMBAT_START]`/`[COMBAT_END]` tag in the response parser, see `lib/game/response-parser.ts`, to make this explicit rather than the current keyword sniffing in `game-board.tsx:199`).
- **Ready-check before start.** `players.is_ready` already exists and `updatePlayerReady` (`game-actions.ts:756`) sets it but nothing reads it. Gate `startGame` on all non-owner players being ready (owner can force-start), and surface ready state in the waiting room (Phase 3 UI). The "Roll for initiative!" system event (`game-actions.ts:617`) becomes real: emit per-player initiative rolls as `dice_roll` events.
- **AFK / turn deadline.** When a turn is claimed, set `turn_deadline_at = now() + interval` (configurable per session, default 120s). A server action `skipIfExpired(session_id)` (callable from the SSE tick and from any player's client) checks the deadline against `session_presence` (Phase 1): if the current-turn player is `offline` or past deadline, advance the pointer and write a `system` event ("X was away — their turn was skipped"). This replaces the today-unused owner-only `advanceTurn`.
- **Manual skip / pass.** Keep an owner/host `advanceTurn` (rename to `skipCurrentTurn`) and add a self-serve `passTurn(session_id)` so a player can voluntarily yield.
- **Preserve concurrency hardening.** Keep the atomic claim pattern (`UPDATE ... WHERE current_turn_player_id IS NULL ... RETURNING`) from `processPlayerAction:687`. Initiative advance must remain a single conditional UPDATE keyed on the *expected current* turn id (compare-and-swap) so two near-simultaneous "advance" calls can't double-advance: `UPDATE game_sessions SET current_turn_player_id = :next WHERE id = :sid AND current_turn_player_id = :expectedCurrent`.

**New migration `019_turn_engine.sql`:** `players` add `initiative int`, `turn_index int`; `game_sessions` add `turn_mode`, `round`, `turn_started_at`, `turn_deadline_at`; backfill `turn_index` from `created_at` ordering for in-flight sessions.

**Exit criteria:** A 3-player combat runs in correct initiative order across rounds; an AFK player is auto-skipped within the deadline and re-enters at their initiative slot on return; exploration outside combat lets any player act (simultaneous); two clients hitting "advance" at once advance exactly one seat (compare-and-swap proven by a concurrency test).

---

## Phase 3 — Presence & typing (live party awareness)

**Theme:** make the party feel *present* — who's online, whose turn, who's typing.

**Goals:** Render the `session_presence` data from Phase 1 as live online/away badges, a turn spotlight, and per-player typing indicators; wire typing through a cheap channel that does not write a `game_events` row per keystroke.

**Key tasks:**
- **Presence in the sync frame.** Extend the SSE `sync` payload in `events/route.ts` (the object built at `:99`) with `presence: [{ playerId, status, isTyping, lastSeenAt }]` joined from `session_presence`. Extend `SyncData`/`PlayerSync` in `useGameEvents.ts` accordingly and surface it in `useGameData`.
- **Typing indicator transport.** Add `POST /api/game/[sessionId]/typing` (mirrors `broadcast/route.ts`: anon-cookie auth, `rejectCrossOrigin`, validates membership) that flips `session_presence.is_typing` with a short server-side TTL (auto-clears after ~5s via the next presence tick if not refreshed). Do **not** route typing through `game_events` (it would pollute the log and the rolling summary). Debounce client-side in `game-board.tsx` (fire on input change, throttle to ~1/2s).
- **Turn spotlight UI.** The current turn banner (`game-board.tsx:586`, "Your turn / Waiting for X…") is the seed. Upgrade the party panel (`GameSidebar` / `MobileDrawerContent`) to show, per member: online dot (from presence), "typing…" ellipsis, an initiative-order badge (Phase 2 `turn_index`), and a clear highlight on the active player. The waiting room (`waiting-room.tsx`) gains ready/online badges.
- **Connection status to the user.** `useGameEvents` already exposes `isConnected`; surface a subtle "reconnecting…" chip in `GameHeader` when the watchdog (Phase 1) is mid-reconnect, so a stalled stream is visible rather than silent.

**Exit criteria:** Each player sees every other member's online/away state update within one heartbeat interval; a "typing…" indicator appears within ~1s of another player typing and clears within ~5s of them stopping; typing produces **no** rows in `game_events`; the active-turn player is unambiguously highlighted for all members.

---

## Phase 4 — Lobby & matchmaking (browse, create, join, host controls)

**Theme:** turn "paste a uuid" into a real lobby with public/invite-only games and host controls.

**Goals:** A browsable list of joinable public campaigns; richer create flow (party size, public/invite-only, mode); host controls to kick and ban.

**Key tasks:**
- **Public discovery.** Add `is_public boolean NOT NULL DEFAULT false` to `game_sessions` (migration 020) and a `listPublicSessions()` server action returning `status IN ('waiting','playing')`, `is_public = true`, not full, with a member count and owner display name. Add a **discovery view in the multiplayer tab** of `game-lobby.tsx` (today it only has "join with code" + "create"). Index `(is_public, status, updated_at)` for the listing query.
- **Configurable party size.** `createGameWithEmptyPlayer` (`game-actions.ts:70`) hardcodes `max_players: 4`. Take `maxPlayers` (2–6, validated) and `isPublic`, `turnMode` as inputs; surface controls in the "Forge a Campaign" card. `max_players` is already read from the row in join paths (good) — remove any remaining hardcoded `|| 4` fallbacks in favor of a `DEFAULT_MAX_PLAYERS` constant.
- **Host membership controls.** Add `kickPlayer(session_id, player_id)` (owner/host only): deletes the target's `players` row (inventory cascades via FK), writes a `system` event, and clears `current_turn_player_id` if it pointed at them (re-using Phase 2's compare-and-swap advance). Add a `session_bans` table (migration 020: `session_id`, `user_id`, `created_at`, PK `(session_id,user_id)`) checked in **all** join paths (`joinGameSession`, `joinGameSessionWithInvite`, `joinGameSessionEmpty`) so a banned user cannot rejoin even with a valid invite link.
- **Capacity + status guards already exist** in join transactions — extend them to also reject `is_public=false && no invite` and `banned` uniformly. Centralize the join authorization into one `assertCanJoin(session, userId, opts)` helper to kill the current divergence between the three join functions.

**New migration `020_lobby.sql`:** `game_sessions` add `is_public`; `CREATE TABLE session_bans (...)`; discovery index.

**Exit criteria:** A public campaign appears in another account's lobby list and is joinable in two clicks; party size set at creation is enforced; a kicked player is removed live (their seat frees, turn order re-derives) and a banned player's rejoin attempt is rejected on every join path including direct invite token.

---

## Phase 5 — Invites & join requests (expiring links, approvals)

**Theme:** make sharing first-class and add a request/approve gate for public games.

**Goals:** Surface expiring invite links in the lobby/waiting room with real lifecycle UX; add a join-request → host-approval flow for public sessions where the host wants to vet entrants.

**Key tasks:**
- **Surface invites in the UI.** `createSessionInvite` (`game-actions.ts:277`) mints a 7-day token with optional `max_uses` but **nothing in the UI calls it** — `waiting-room.tsx` and `game-lobby.tsx` build raw `/join/<sessionId>` links by hand, bypassing the token entirely. Wire the waiting room "Invite Link" section to `createSessionInvite` and the `/join/[token]` route to `joinGameSessionWithInvite`; show expiry countdown, uses remaining, a regenerate button, and a revoke action (add `revoked_at` to `session_invites`, migration 021).
- **Join requests for public games.** Add `session_join_requests` (migration 021: `id`, `session_id`, `user_id`, `status` `pending|approved|denied`, `requested_at`, `decided_at`, `decided_by`). A new `requestToJoin(session_id)` for public sessions whose owner enabled `require_approval` (new boolean on `game_sessions`); host sees pending requests in the waiting room / a host panel and calls `approveJoinRequest` / `denyJoinRequest`. Approval creates the empty player row (reusing `joinGameSessionEmpty`'s transaction). Requests and decisions push as SSE `system`/sync frames so the requester sees the outcome live.
- **Expiry & cleanup.** A cleanup pass (extend whatever retention job Phase 10 of the main plan introduces) deletes expired/revoked invites and stale `pending` requests. Make `joinGameSessionWithInvite` reject `revoked_at IS NOT NULL`.

**New migration `021_invites.sql`:** `session_invites` add `revoked_at`; `game_sessions` add `require_approval boolean DEFAULT false`; `CREATE TABLE session_join_requests (...)`.

**Exit criteria:** A waiting-room invite link carries a real token with visible expiry/uses; revoking a link blocks subsequent joins immediately; on an approval-gated public game, a requester's join shows as "pending" to them and "X wants to join" to the host, and approval drops them into character creation live without a page reload.

---

## Phase 6 — Shared world-state integrity (concurrency, reconciliation, shared vs per-player resources)

**Theme:** decide what is shared vs personal, and make concurrent edits safe and consistent.

**Goals:** Define and enforce the shared/per-player boundary for gold, inventory, and world location; harden optimistic UI reconciliation; eliminate the remaining races in state application.

**Key tasks:**
- **Shared vs per-player model — decide and implement.** Today *everything* is per-player on the `players` row (gold, inventory, XP, location, conditions). Introduce an explicit policy:
  - **Per-player (keep):** HP, conditions, death saves, spell slots, XP/level, equipped items.
  - **Shared (new, optional per session):** a *party purse* and *party stash*. Add `game_sessions.party_gold int` and a `party_inventory` table (migration 022) plus a `gold_mode varchar(20)` (`'personal' | 'party'`). When `gold_mode='party'`, the `[GOLD_GAINED]`/`[GOLD_LOST]` tag application in `processPlayerAction` (`:997`) targets `party_gold` (guarded `UPDATE ... SET party_gold = GREATEST(0, party_gold + :delta)` — atomic, no read-modify-write) instead of the actor's `players.gold`.
- **Make state application atomic.** Several blocks in `processPlayerAction` do read-then-write (`:807` XP, `:842` damage, `:996` gold, `:1006` location) which can lose updates if two turns interleave. In simultaneous mode (Phase 2) this is now reachable. Convert numeric deltas to single guarded SQL updates (`SET gold = GREATEST(0, gold + :delta)`, `SET experience_points = experience_points + :delta`) and wrap the level-up read/derive/write in a `tx` with `.for("update")` on the player row (mirror the existing `applyDeathSave` pattern at `:177`).
- **Optimistic UI reconciliation.** `game-board.tsx` appends a synthetic `optimistic-pending` event (`:406`) and clears it after the server returns. With multiple actors, the local echo can collide with another player's incoming events. Reconcile by event identity: when the real `player_action` arrives over SSE (match on author + content), drop the optimistic twin in `mergeEventsById` (`lib/game/events.ts`) rather than by the current "clear on my own await" timing. Add a client `pendingByClientId` map keyed by a generated client id echoed back in the event payload.
- **Conflict surfacing.** When a player's action is rejected for `NOT_YOUR_TURN` (Phase 2), the optimistic echo must roll back cleanly (it already restores input at `game-board.tsx:328`) — extend to also remove the optimistic event so it never lingers.

**New migration `022_shared_state.sql`:** `game_sessions` add `party_gold`, `gold_mode`; `CREATE TABLE party_inventory (... session_id FK CASCADE ...)`.

**Exit criteria:** Two players acting in the same exploration window never lose a gold/XP update (concurrency test on the guarded updates); party-gold mode credits/debits the shared purse atomically; optimistic echoes never duplicate or orphan when another player's events interleave.

---

## Phase 7 — Party social layer (roles, party chat, votes, emotes)

**Theme:** the human glue — talk, vote, react — separate from DM narration.

**Goals:** Add party roles (host/co-host/player/spectator), an out-of-character party chat channel distinct from the DM narrative, action voting for group decisions, and lightweight emotes.

**Key tasks:**
- **Roles.** Add `players.party_role varchar(20) NOT NULL DEFAULT 'player'` (`'host' | 'cohost' | 'player' | 'spectator'`, migration 023). Owner is `host`; host can promote a `cohost` (who shares kick/skip/approve powers from Phases 2/4/5). Replace the scattered `session.owner_user_id === userId` checks (e.g. `advanceTurn:647`, `setSessionInviteOnly:241`, `startGame`) with a `hasHostPower(session, player)` helper that accepts host **or** cohost.
- **Party chat vs DM narration.** Add `event_type = 'party_chat'` to the `game_events` enum usage (it's a free `varchar`, no migration needed for the type, but document it). Party chat is OOC, **never** fed to the DM prompt — exclude `party_chat` from the `recentEvents`/`eventHistory` builders in `callDungeonMasterAI` (`:241`, `:271`) and from `maybeUpdateStorySummary`. Add a chat composer + channel toggle (Story | Party) in `game-board.tsx`; chat posts via the existing `broadcast` route extended to accept `party_chat` (currently it only accepts `player_action` — widen the zod literal at `broadcast/route.ts:15` and keep the server-authoritative event types blocked).
- **Action voting.** For group decisions ("the party votes to enter the cave"), add a `session_votes` table (migration 023: `id`, `session_id`, `prompt`, `options jsonb`, `created_by`, `closes_at`, `result`) and `castVote(vote_id, choice)` writing to a `vote_choices` table keyed `(vote_id, player_id)`. A host/cohost opens a vote; the resolved winner is posted as a `system` event and *can* be submitted as the party's action (host confirms). Surfaces live via SSE sync.
- **Emotes/reactions.** Lightweight reactions on events (👍 ⚔️ 😱) stored in `event_reactions (event_id, player_id, emoji)` (migration 023) or, to avoid table sprawl, transported ephemerally via the typing-style presence channel from Phase 3 (no persistence). Prefer ephemeral for emotes; persist only votes and chat.

**New migration `023_party_social.sql`:** `players` add `party_role`; `CREATE TABLE session_votes`, `vote_choices` (and optionally `event_reactions`).

**Exit criteria:** A cohost can run host actions; party chat is visible to all members, never leaks into DM context (verified by inspecting the prompt), and never counts toward AI quota; a vote opens, collects choices live, resolves, and posts its outcome; emotes appear in real time for all members.

---

## Phase 8 — Session lifecycle (pause/resume for groups, host migration, reconnection grace, save/restore)

**Theme:** keep a campaign alive across disconnects and host departures.

**Goals:** Group-aware pause/resume; automatic host migration when the owner leaves; a reconnection grace window so a flaky connection doesn't drop a player from the turn order; clean save/restore.

**Key tasks:**
- **Host migration.** The biggest lifecycle gap: `leaveGameSession` (`game-actions.ts:191`) **hard-deletes the entire campaign when the owner leaves** (FK cascade). For multiplayer this is catastrophic — one person quitting nukes everyone's progress. Change owner-leave behavior: if other members remain, **transfer ownership** to the longest-tenured cohost (else longest-tenured player), update `game_sessions.owner_user_id`, promote them to `host` (Phase 7), write a `system` event, and only delete the player's own row. Solo sessions and "last member leaves" keep the delete path. This requires loosening the `game_sessions.owner_user_id` FK semantics only at the app level (the column stays `NOT NULL`; we reassign, not null it).
- **Reconnection grace.** When a player goes `offline` (Phase 1 presence) mid-game, do **not** immediately remove them from turn order. Mark them away; Phase 2's AFK skip passes their turn but keeps their `turn_index`. Only after a grace window (e.g. 5 min offline, configurable) does a host action or cleanup job offer to remove them. Add `players.disconnected_at timestamp` (migration 024) set/cleared by the presence transitions.
- **Group pause/resume.** Today `pauseGameSession` only pauses **solo** sessions (`game-actions.ts:160` checks `max_players === 1`); multiplayer "keeps running." Add explicit host-driven group pause (`status='paused'`) that blocks `processPlayerAction` (the status guard at `:670` already rejects non-`playing`) and a resume that any member can trigger when the host is gone (already partially present in `resumeGameSession:169`). Auto-pause a campaign when **all** members go offline (cleanup job), auto-resume when one returns.
- **Save/restore.** State is already fully persisted (no in-memory game state), so "restore" is mostly UX: re-entering a `paused`/`waiting` campaign should land in the right view (`game-room.tsx` already routes on `status`). Ensure the turn pointer and round survive pause (they do, being columns) and that initiative isn't re-rolled on resume.

**New migration `024_lifecycle.sql`:** `players` add `disconnected_at`; optional `game_sessions.paused_by`/`paused_at` for audit.

**Exit criteria:** The owner leaving a populated campaign transfers host to another member and preserves all progress (no cascade delete); a player who disconnects and returns within grace keeps their turn slot; a host pause blocks all party actions and resume restores play at the correct round/turn; "all offline → auto-pause" and "first return → auto-resume" both fire.

---

## Phase 9 — Spectators, async play, and the AI-turn quota model for parties

**Theme:** let people watch, let people play on their own schedule, and fix *who pays*.

**Goals:** Read-only spectators; asynchronous (non-realtime, take-your-turn-when-you-can) play mode; and — most importantly — a fair, predictable AI-turn quota model for shared campaigns.

**Key tasks:**
- **Spectators.** With `party_role='spectator'` (Phase 7), allow joining without a character: SSE read access (validate spectator membership in `events/route.ts` auth at `:33` — currently requires a `players` row; add a spectator membership check), no `player_action` ability (broadcast/`sendPlayerAction` reject spectators), visible in the presence list as "watching." A `spectatable boolean` on `game_sessions` (migration 025) lets hosts allow/deny spectators; public games may surface a "Watch" button in the lobby (Phase 4 list).
- **Async play mode.** Add `pace varchar(20)` (`'live' | 'async'`, migration 025). In `async` mode: no AFK auto-skip (Phase 2 deadlines disabled), turns can be taken hours apart, and **notifications** matter — add a hook (email via the Phase 5 Resend integration, or in-app) "it's your turn in <campaign>." The turn engine is otherwise identical; only the deadline/AFK behavior and notification differ. SSE remains useful but the client must tolerate long idle (the Phase 1 watchdog + resume cursor cover this).
- **AI-turn quota for parties — the core economics decision.** Today every DM turn is metered to the *acting* user: `checkAiQuota(userId)` counting that user's `ai_audit_log.kind='turn'` rows (`game-engine-actions.ts:711`, `lib/billing/quota.ts:55`). In a shared campaign this is wrong on three counts: (a) it's **unpredictable** — cost falls on whoever happens to click; (b) it **punishes the active player** and lets passive members ride free; (c) a free-tier member in a paid host's game is gated by *their* 25-turn limit even though the host is paying. Pick and implement one model (recommend **Model B**):
  - **Model A — actor pays (status quo):** keep as-is. Simplest, but unfair and confusing for groups. Reject for shared campaigns.
  - **Model B — host's plan funds the campaign (recommended).** Meter DM turns against the **session owner's** quota, not the actor's. `checkAiQuota` is called with `ownerUserId` (resolve from `game_sessions.owner_user_id`) for multiplayer turns; `ai_audit_log` gains a `billed_user_id` column (migration 025) distinct from the `user_id` who acted (kept for analytics). The host's tier also sets the **model routing** (`getModelForTier`) and **mature-mode entitlement** for the whole party — so a free guest in a Hero's campaign gets Hero-quality DMing on the host's dime. Host sees a party-usage meter ("party used 412/1500 turns"). This makes group play a reason to *buy the bigger tier* — a clean upsell.
  - **Model C — pooled/seat-based:** the `subscription.seats` column already exists (`schema.ts:66`); a future seat-based plan splits a shared pool. Heavier billing work; note as a follow-on, not in scope now.
  - **Mature-mode entitlement in parties:** with Model B, `effectiveNsfw` (`game-engine-actions.ts:720`) keys mature on the **host's** tier perk + the session's `content_mode`, but the **per-actor adult age gate** (`isAdultAccount()`) must still apply to each acting user individually (a minor in an adult's mature game still must not receive explicit content). Keep `isAdultAccount()` per-actor; move the tier-perk check to the host.

**New migration `025_spectators_async_billing.sql`:** `game_sessions` add `spectatable`, `pace`; `ai_audit_log` add `billed_user_id text REFERENCES "user"(id) ON DELETE SET NULL` (SET NULL, consistent with the existing audit-log FK policy in migration 013).

**Exit criteria:** A spectator can watch a public game live but cannot act; async mode lets a turn be taken a day later with a "your turn" notification and no auto-skip; **multiplayer DM turns are billed to the host's plan** with a visible party-usage meter, a free-tier guest in a paid host's game plays at the host's model tier, and the per-actor adult age gate still blocks mature content for non-adult actors.

---

## Phase 10 — Scale, cost, moderation & safety

**Theme:** make it cheap to fan out, safe to play in, and observable at party scale.

**Goals:** Bound the per-session realtime cost; enforce DB query/connection budgets; ship the moderation toolkit (report, content gating per session, anti-grief) and the abuse-resistance multiplayer needs.

**Key tasks:**
- **SSE fan-out cost.** With N members each holding a stream, the Phase-1 work removed idle polling, but verify the fan-out: one DB NOTIFY listener per session (not per connection) feeding an in-process bus is the target so a 6-player session is ~1 listener, not 6 pollers. Measure `events/route.ts` query count and Neon connection count under a 6×3-session load test; document a per-session connection budget. If multi-instance deployment breaks the in-process bus, adopt a shared pub/sub (e.g. a lightweight Redis/Upstash channel) — flag the cost.
- **Presence storage cost.** `session_presence` writes on every ping (Phase 1). Throttle `last_seen_at` updates (only write if >X seconds stale) to avoid a write per ping per player; a stale-row cleanup job purges presence for finished sessions.
- **DB query budgets.** The sync snapshot and event fetch are the hot path; ensure the Phase-1 `(session_id, seq)` index and the existing `(session_id, created_at)` index cover them; add `EXPLAIN`-verified indexes for the lobby listing (Phase 4) and join-request/presence queries.
- **Moderation toolkit.** Build on roles (Phase 7) and bans (Phase 4): a `report` action (`session_reports` table, migration 026: reporter, target, reason, context event id) routed to the admin dashboard (the app already has an admin role, `schema.ts:17`); host content-gating already exists per session via `content_mode` — make sure a member can't force mature in a `standard` session (the server already clamps this at `game-engine-actions.ts:720`, but re-verify under the Phase-9 host-tier model). Add a per-session "content level" the host sets at creation that **caps** mature regardless of individual tiers.
- **Anti-grief.** Rate-limit party chat and emotes (reuse `lib/security/rate-limit.ts`, the same fixed-window limiter `processPlayerAction` uses at `:703`); cap invite/regenerate frequency; cap join-request spam per user per session; ensure kicked/banned users (Phase 4) cannot re-grief. Guard the new `typing`/`broadcast`/vote endpoints with `rejectCrossOrigin` like the existing broadcast route (`broadcast/route.ts:28`).
- **AI-turn fairness across a party.** Beyond billing (Phase 9), add a per-session turn-rate fairness guard so one hyperactive member can't burn the host's whole quota in minutes (e.g. soft cap of M DM turns per player per hour within a session, configurable). Surface the party-usage meter prominently as it approaches the host's monthly limit (reuse the Phase 6 quota-meter UX from the main plan).

**New migration `026_moderation.sql`:** `CREATE TABLE session_reports (...)`; optional `game_sessions.content_cap varchar(20)`; indexes for lobby/presence/request queries.

**Exit criteria:** A 6-player session holds one DB listener and meets a documented connection/query budget under load; presence writes are throttled; a member can report another and it lands in the admin dashboard; host content-cap is enforced over individual entitlements; party chat/invite/join-request spam is rate-limited; no cross-origin endpoint is unguarded.

---

## Cross-cutting notes

**Sequencing & what can parallelize.**
- **Strictly sequential foundation:** Phase 1 (transport + presence table + `seq` cursor) → Phase 2 (turn engine reads presence for AFK) → Phase 3 (renders presence). Don't start 2 before 1's `session_presence` and heartbeat exist.
- **Parallelizable after the foundation:** Phase 4 (lobby) and Phase 5 (invites/requests) can run together after Phase 3 (both are membership/social surface work). Phase 6 (state integrity) can proceed in parallel with 4/5 since it's engine-internal, but its simultaneous-mode races only become reachable once Phase 2 lands.
- **Phase 7 (social)** depends on roles, which Phase 8 (host migration, cohost handoff) also needs — land the `party_role` column (Phase 7) before Phase 8's migration logic.
- **Phase 9** is mostly independent but its quota-model change touches the same `processPlayerAction` quota call as Phase 2/6 — coordinate so the metering refactor happens once.
- **Phase 10** is continuous: load-test and index as each phase adds queries; do the final fan-out/cost validation last.

**The quota/economics question (decide before Phase 9 ships — it affects pricing).** Current behavior meters each acting user individually (`checkAiQuota(userId)` over their own `ai_audit_log.kind='turn'`). For shared campaigns this is unfair and confusing. **Recommendation: Model B — the session host's plan funds the campaign** (turns metered to `game_sessions.owner_user_id`, model tier and mature-tier-perk derived from the host, per-actor adult age gate retained). This makes "host a party" a concrete reason to buy a higher tier and removes the "free guest is gated by their own 25 turns inside a paid game" wart. It requires a `billed_user_id` split in `ai_audit_log` (analytics keep the real actor) and a party-usage meter in the HUD. Model C (seat-based pools, leveraging the existing `subscription.seats`) is a future option, not this rework.

**Migration ledger.** New migrations land sequentially: `018_presence`, `019_turn_engine`, `020_lobby`, `021_invites`, `022_shared_state`, `023_party_social`, `024_lifecycle`, `025_spectators_async_billing`, `026_moderation`. Each registers itself in `schema_migrations` (see `scripts/014_turn_queue.sql`), uses plain statements only (no `DO`/dollar-quoting, per `scripts/apply-sql-migration.mjs`), and adds the column to `lib/db/schema.ts` in the same PR so code and DB stay in lockstep. Keep the audit-log FK policy (`ON DELETE SET NULL`) for anything billing-related (migration 013 rationale: deleting a game must never refund quota).

**Key risks.**
- **Neon serverless + `LISTEN/NOTIFY`:** pooled connections don't support `LISTEN`; a dedicated connection per session listener has a connection-count cost. Have the in-process-bus fallback ready and budget connections explicitly (Phase 1/10). On multi-instance Vercel, the in-process bus does not fan out across instances — the shared pub/sub path (Phase 10) is the real fix and must be costed.
- **Host migration correctness:** the owner-leave path currently cascade-deletes the campaign; the Phase 8 change is the highest-stakes behavioral edit in the plan. Gate it behind a test that proves "owner leaves populated game → ownership transfers, zero rows deleted except the leaver's player + inventory."
- **Concurrency under simultaneous mode:** dropping the turn gate (Phase 2) makes the read-modify-write blocks in `processPlayerAction` (gold/XP/location) genuinely racy. They MUST be converted to guarded single-statement updates (Phase 6) before simultaneous mode is enabled in production.
- **Quota model migration:** switching to host-billing (Phase 9) changes who is charged; communicate it and back-test against `ai_audit_log` so no one is double-billed during cutover (the `kind='turn_followup'` no-charge convention at `game-engine-actions.ts:738` must be preserved under `billed_user_id`).
- **Mature-content safety in mixed parties:** the per-actor age gate must remain per-actor even when the host's tier unlocks mature for the session — never let host entitlement override an individual non-adult actor's content gate.
