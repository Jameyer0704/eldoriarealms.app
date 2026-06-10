# Eldoria — 10-Phase Improvement Plan

Date: 2026-06-10
Source: six parallel domain audits (security, game engine, AI layer, frontend, data layer, tests/CI) covering every file in the repo. Findings referenced inline as file:line.

How to read this: phases are ordered by risk — money-losing and integrity-destroying problems first, growth work last. Each phase lists goals, key tasks, and exit criteria. Phases 1–3 should be treated as blocking before any marketing push; the app is live with real Stripe billing today.

---

## Phase 1 — Stop the bleeding: API abuse & revenue protection (Security/Infra)

The audits' single biggest finding: AI endpoints that cost real money are publicly callable.

- **Gate `/api/tts` and `/api/generate-scene`** with `requireAuth()` + `checkAiQuota()` and per-tier feature checks (images: medium+; TTS: advanced+ per `lib/billing/plans.ts` perks). Today both routes are unauthenticated free compute (app/api/tts/route.ts, app/api/generate-scene/route.ts).
- **Validate `nsfwMode` against `session.content_mode`** in `sendPlayerAction` and both `/api/dm` routes — clients can currently force grok-4 mature mode in standard sessions (game-engine-actions.ts:480).
- **Rate limiting**: per-user and per-IP sliding window (e.g. @upstash/ratelimit or a Postgres-backed limiter) on `/api/dm*`, `/api/tts`, `/api/generate-scene`, and auth endpoints.
- **Origin checks** on all custom POST routes (CSRF posture; Better Auth covers only `/api/auth`).
- **Fail-fast webhook secret**: `lib/auth-server.ts:38` passes `"" ` when `STRIPE_WEBHOOK_SECRET` is unset — throw instead when Stripe is configured.
- **Quota fail-closed decision**: `lib/billing/quota.ts` currently fails open on DB error; change to fail-closed with a clear 503 for paid endpoints, keep fail-open only for the free guest tier.
- **Rotate the Stripe restricted keys** (they were shared in chat) and move all logging of upstream errors behind redaction.
- **Meter TTS/image calls** into `ai_audit_log` (add a `kind` column: turn | tts | image) so every paid AI call is counted.

Exit: an unauthenticated curl to any AI endpoint returns 401/403; a quota-exhausted user is blocked on all AI surfaces; Stripe webhook rejects unsigned payloads; new keys live.

## Phase 2 — Data integrity foundation (Database)

- **Foreign keys everywhere**: players.session_id/user_id → game_sessions/user, game_events, ai_audit_log, game_engine_outputs, inventory.player_id, session_invites — all currently plain text with no FKs (lib/db/schema.ts). Add `ON DELETE CASCADE` and delete the hand-rolled cascade in `leaveGameSession`.
- **Migration runner**: adopt drizzle-kit (or formalize scripts/apply-sql-migration.mjs) with a tracked `schema_migrations` table, ordered application, and a startup assertion that code matches DB.
- **Fix schema drift**: world tables (`world_state`, `world_locations`, `npcs`, `quests`) exist in migration 002 but not in Drizzle schema — add or drop them deliberately.
- **Transactions** around every multi-table write: createGameWithEmptyPlayer, invite join (+ unique (session_id, user_id) constraint), level-up, death saves, item grants.
- **Indexes**: (session_id, created_at DESC) on game_events; owner_user_id on game_sessions; user_id on players; verify with EXPLAIN.
- **Constraints**: NOT NULLs on core character columns (with backfill), max_players read from the row instead of hardcoded 4, maintained `updated_at` via helper.
- **Pool config** for Neon serverless (max, idle timeout) in lib/db/index.ts.
- **Retention**: archival/cleanup job for game_events beyond N days on finished sessions.

Exit: fresh DB can be built from migrations alone; orphaned-row queries return zero; concurrent join/death-save tests pass.

## Phase 3 — Game-rules correctness & anti-cheat (Gameplay)

- **Server-authoritative dice**: reject client actions starting with `[DICE ROLL RESULT]`; the server rolls (lib/game/dice.ts already uses crypto RNG) and injects results into the DM prompt itself (game-engine-actions.ts:512 is currently a cheat vector — fake nat-20s).
- **Complete spell-slot tables** for all casters (Sorcerer/Bard/Druid/Warlock/Paladin/Ranger get `{}` today — lib/game/skills.ts:150) and fix rest mechanics: non-Warlocks recover slots only on long rest (game-engine-actions.ts:703–724 currently leaves them broken).
- **Death saves**: transaction-wrapped, validated against `is_dying`, nat 20/1 double-count format (`[DEATH_SAVE: success:2]`).
- **Combat**: real enemy AC instead of the hardcoded 12 (combat-actions.ts:96), weapon-ownership validation, and a turn queue for multiplayer (no enforcement exists).
- **Validation**: spell-cast level vs class max, ability-score caps at every entry point, canonical item-catalog warnings for AI-invented items.
- **Decide the XP curve** (current level×1000 house rule vs SRD table) and document it.

Exit: a hostile client cannot alter rolls, slots, or items; rules-v2 test suite extended to cover rests, death saves, and casting for every class.

## Phase 4 — AI cost control & robustness (AI/LLM)

- **Context budget**: cap and summarize event history (rolling summary row per session) instead of raw last-15-events + unbounded prompt growth; add per-request token telemetry (prompt/completion) into ai_audit_log.
- **Tier-aware model routing**: free → grok-3-mini, basic/medium → grok-3, advanced/max → grok-4 for mature mode (lib/ai/provider.ts is static today).
- **Prompt-injection hardening**: sanitize player-sourced fields (character_name, location, session name) and delimit player action input clearly; add a regression suite of injection attempts.
- **Structured output**: move the bracket-tag protocol toward tool/JSON output or add fuzzy tag parsing + parser-miss logging (response-parser.ts fails silently on case/whitespace variants).
- **Retry budget**: cap retries at 2 with jitter, surface retry state to the user, timeout on the scene-prompt synthesis call.
- **Cost dashboard**: weekly per-tier spend report from ai_audit_log vs subscription revenue — the unit economics of the $9/$20/$30/$100 tiers need real data to tune quota numbers.

Exit: per-turn token costs visible per user/tier; long sessions stay under a fixed prompt budget; injection suite passes.

## Phase 5 — Account & identity maturity (Auth)

- **Email verification** (Better Auth `emailVerification` + Resend/Postmark) and **password reset** — both absent today; resets are the #1 support ticket otherwise.
- **Account settings**: change email/password, delete account (GDPR-style erasure cascades through FKs from Phase 2).
- **Server-side age gate**: date-of-birth attestation stored on the account, required before mature content; the current localStorage flag (game-board.tsx:226) is trivially bypassed and inadequate for an adult product. Track jurisdictional age-verification laws (UK OSA, US state laws) as a compliance work item.
- **Session management**: list/revoke devices, anon-cookie rotation, invite-only toggle on multiplayer sessions (join-by-uuid griefing finding).
- **Optional**: OAuth providers (Google blocks adult apps — verify policy first), 2FA for high tiers.

Exit: unverified emails can't subscribe; password reset works end-to-end; mature mode requires a server-verified adult account.

## Phase 6 — Billing maturity & payment risk (Payments)

- **Stripe ToS risk is existential**: adult content is on Stripe's restricted list; the live account can be terminated with funds held. Evaluate adult-friendly processors (CCBill, Segpay, Epoch, Verotel) and design the billing layer behind an interface so the processor is swappable. This is the most important strategic task in the plan.
- **Webhook completeness**: handle invoice.payment_failed (dunning emails), subscription pause, refunds; idempotency on event handling; integration tests with signed test events.
- **Customer billing portal** configured in Stripe (the cancel flow depends on it), proration policy on tier changes, receipts.
- **Usage UX**: quota meter in the game HUD ("412/500 turns"), upgrade prompts at 80%, grace turns at the boundary.
- **Stripe Tax** registration decision; terms of service + refund policy pages (required by card networks).
- **Free-trial / promo strategy** once unit economics from Phase 4 are known.

Exit: failed payments downgrade gracefully with notice; every webhook type in the live endpoint is handled and tested; processor-migration plan documented.

## Phase 7 — Real-time multiplayer (Platform)

- **Replace 5s polling with SSE**: `hooks/useGameEvents.ts` is fully built (reconnect/backoff) but unused; game-board.tsx polls instead. Wire it in and delete the interval.
- **Turn queue & presence**: enforce turn order server-side, show who's typing/acting, handle concurrent submissions with the Phase 2 transactions.
- **Reduce SSE query load**: only send session/player sync frames on change (events route re-queries both every 2s today).
- **Optimistic UI** for the player's own action while narration streams; consider streaming DM narration (AI SDK streamText) for perceived latency.
- **Spectator/invite UX**: invite links with expiry surfaced in lobby (session_invites table exists but flow is minimal).

Exit: two-browser playtest shows sub-second event propagation, enforced turns, and no duplicate actions under racing.

## Phase 8 — Frontend quality & accessibility (Web)

- **Decompose game-board.tsx** (1,066 lines, 20+ state vars, blanket eslint-disable on exhaustive-deps) into container/viewport/footer/panels; remove the disable and fix the stale-closure bugs the audit flagged.
- **Accessibility**: re-enable pinch zoom (layout.tsx viewport currently blocks it — WCAG violation), aria-labels on icon buttons, contrast pass on world-map custom colors, keyboard navigation, focus management in drawers/modals.
- **Loading/error states**: suspense boundaries on account/pricing, skeletons for quota fetch, error fallbacks instead of blank panels.
- **Content presentation**: entry content warning for the product as a whole, consistent fantasy design system (the new auth/pricing pages should share tokens with the game), delete the unused styles/globals.css.
- **State hygiene**: SWR/React Query (or server components + revalidation) for session lists instead of manual refresh; structural diffing on event merge to cut re-renders.

Exit: Lighthouse a11y ≥ 95 on lobby/auth/pricing; no eslint-disable on hooks rules; game board split into ≤300-line components.

## Phase 9 — Testing, CI, and engineering hygiene (DevEx/QA)

- **Server-action tests** (the core business logic has zero coverage): game creation/join, sendPlayerAction quota paths, claimGuestGames idempotency, progression/level-up — against a test Postgres (docker or Neon branch).
- **Billing integration tests**: quota windowing against real subscription rows; Stripe webhook signature + lifecycle simulation.
- **Migration tests**: apply-all-from-scratch + idempotent re-run + rollback in CI.
- **E2E in CI**: Playwright with mocked AI responses gating merges; optional nightly REAL_AI_E2E with budget caps.
- **Toolchain**: pin the four `latest` deps (ai, @ai-sdk/anthropic, @neondatabase/serverless, @vercel/analytics), add Dependabot/Renovate, Prettier config, vitest coverage with a 60%+ threshold on lib/ and app/actions, drizzle-kit, .nvmrc/engines.
- **Consolidate test suites** (rules-v2 vs response-parser tag duplication).

Exit: CI runs lint+typecheck+unit+integration+e2e+build; coverage report on every PR; lockfile-only dependency drift.

## Phase 10 — Observability, ops & growth (Full team)

- **Observability**: Sentry (server + client), structured AI-call tracing, alerting on webhook failures, quota anomalies, and xAI spend spikes; uptime checks on the production domain.
- **Analytics funnels**: signup → first game → first paid conversion; per-tier churn; instrument the pricing page.
- **Performance**: image optimization for scene images (cache/store generated art per scene instead of regenerating), edge caching for static surfaces, DB query budgets.
- **Legal & compliance package**: ToS, privacy policy, content policy, DMCA, age-verification posture, processor compliance docs — required before scale for an adult product.
- **Product depth**: finish or remove the dormant world systems (quests/NPCs/world_state tables from migration 002), campaign persistence across sessions, character vault per account, shareable adventure logs.
- **Docs**: README overhaul (setup, env vars, migration story, architecture diagram), runbooks for webhook/key rotation incidents.

Exit: on-call can diagnose a production incident from dashboards alone; weekly KPI report (MRR, AI cost, churn, DAU) generated from real telemetry.

---

## Cross-cutting notes

- **Severity heat map from the audits**: Critical findings cluster in unguarded AI endpoints (Phase 1), missing FKs/transactions (Phase 2), and client-trusted dice (Phase 3). Those three phases remove every Critical.
- **Suggested team mapping**: Phases 1–2 platform/security engineer; 3–4 gameplay + AI engineer; 5–6 full-stack + payments; 7–8 frontend; 9 QA/DevEx; 10 whole team. Phases 1–3 are sequential; 4–6 can run parallel after 1; 7–8 parallel after 2–3; 9 continuous from day one.
- **Key economics question to answer early** (Phase 4 telemetry): cost per AI turn on grok-3/grok-4 determines whether the 500/1500/4000 turn quotas are profitable at $9/$20/$30. Tune before scaling acquisition.
