# Eldoria: Living Realms

An original multiplayer AI fantasy RPG built with Next.js, Vercel, and Neon Postgres.

**Status**: Active development on the `overhaul/improvement-plan` branch. Major 10-phase improvement plan (security, data integrity, game rules, AI robustness, auth, billing, realtime, frontend, testing, observability) largely implemented. See `docs/IMPROVEMENT_PLAN.md` and `OVERHAUL_SUMMARY.md` for history and remaining work.

## Built with v0

This repository is linked to a [v0](https://v0.app) project. Continue developing by visiting the link below — start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_gC37cteEpC9ZX1zbBf0WRQFN2lTH)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Required Environment Variables

```bash
DATABASE_URL="postgres://..."          # Neon Postgres in production, or any Postgres URL locally
XAI_API_KEY="xai-..."                  # xAI — DM narration, scene images, and TTS
# Optional model overrides (defaults are current as of Dec 2026):
# XAI_MODEL="grok-4.20-0309-non-reasoning"
# XAI_UTILITY_MODEL="grok-4.20-0309-non-reasoning"   # story summaries
# XAI_IMAGE_MODEL="grok-imagine-image"
BETTER_AUTH_URL="http://localhost:3000" # canonical app URL, no trailing slash
BETTER_AUTH_SECRET="..."               # Better Auth session secret (any long random string locally)
```

Without `XAI_API_KEY` the app still boots. The opening scene falls back to a
written intro, and the next player action shows a clear “set XAI_API_KEY”
message instead of crashing. Copy `.env.example` to `.env.local`.

xAI is the narration provider. Its acceptable use policy forbids sexualizing
children and pornographic depictions of real people. Fictional adult sexual
content is allowed by default; the only API switch is a stricter
`nsfw: decline` guideline, which Eldoria sends in standard mode and omits in
mature mode. Mature mode is explicit consensual romance between adults aged
21 or older. If a future xAI model starts refusing that fiction, set
`XAI_MODEL` to another provider’s OpenAI-compatible model only after changing
the provider in `lib/ai/provider.ts` — the env var selects the model id, not
a different vendor. A vendor that documents adult fictional content (and still
bans minors) is the right replacement; OpenAI and Anthropic’s usage policies
generally disallow erotic roleplay, so they are a poor fit for mature mode.

Billing (required once subscriptions are live — the app refuses to boot with a
Stripe key but no webhook secret):

```bash
STRIPE_SECRET_KEY="rk_test_... | sk_test_..."   # test locally; a restricted key (rk_) is safer than sk_
STRIPE_WEBHOOK_SECRET="whsec_..."      # `stripe listen` locally, or the Dashboard endpoint in production
# Required before Checkout buttons work. No price id is baked into the code.
# STRIPE_PRICE_BASIC=price_...
# STRIPE_PRICE_MEDIUM=price_...
# STRIPE_PRICE_ADVANCED=price_...
# STRIPE_PRICE_MAX=price_...
# STRIPE_PRICE_TURN_PACK=price_...
# Optional display overrides (defaults in lib/billing/catalog.json):
# FREE_DAILY_AI_TURNS=12
# PLAN_BASIC_USD=15  PLAN_BASIC_TURNS=400
# PLAN_MEDIUM_USD=29 PLAN_MEDIUM_TURNS=900
# PLAN_ADVANCED_USD=49 PLAN_ADVANCED_TURNS=1500
# PLAN_MAX_USD=99 PLAN_MAX_TURNS=3000
# TURN_PACK_USD=5 TURN_PACK_TURNS=40
```

`npm run stripe:products` creates test-mode products only. It refuses a live key.
The displayed dollar amount and the Stripe Price are separate: change both together,
or customers will see one price and be charged another. Mature Mode is not a paid
feature. Subscriptions sell AI turns, scene images, and voice.

Optional / staged:

```bash
RESEND_API_KEY="re_..."                # email verification + password reset (no-op without it)
EMAIL_FROM="Eldoria <no-reply@...>"
CRON_SECRET="..."                      # protects /api/cron/cleanup (set in Vercel Cron)
SENTRY_DSN="..."                       # Server Sentry
NEXT_PUBLIC_SENTRY_DSN="..."           # Client Sentry
SENTRY_ORG="..." SENTRY_PROJECT="..."  # source-map upload (build time)
```

## Database Migrations

Migrations are additive. Apply in order:

```bash
npm run db:migrate:foundation
npm run db:migrate:tokens
npm run db:migrate:auth-billing
npm run db:verify:foundation
```

See `scripts/` for the full numbered set and `scripts/apply-migrations.mjs`.

Rollback example (foundation only):

```bash
psql "$DATABASE_URL" -f scripts/rollback_005_overhaul_foundation.sql
```

## Verification (Full Gate)

Run these before any PR / promotion:

```bash
npm run lint
npm run typecheck
npm run test
npm run coverage
npm run build
```

End-to-end (smoke + core action loop, uses a dev server on :3100 with `SKIP_DATABASE=1` for UI-only tests):

```bash
npm run test:e2e
```

The CI runs lint + typecheck + coverage (with ratcheted thresholds) + build on every PR, plus a Postgres-backed migration apply + idempotency job, and a non-blocking e2e job.

## Current Architecture Notes (Post-Overhaul)

- **Real-time**: SSE (`hooks/useGameEvents.ts` + `app/api/game/[sessionId]/events`) replacing old polling. Turn order enforced server-side via `game_sessions.current_turn_player_id`.
- **Dice & Anti-cheat**: Server-authoritative only (crypto RNG in `lib/game/dice.ts` and `resolvePendingRoll`). Client-supplied `[DICE ROLL RESULT]` tags are rejected.
- **Game Engine**: `app/actions/game-engine-actions.ts` + `lib/game/response-parser.ts` for structured `[ITEM_GAINED]`, `[GOLD_GAINED]`, `[DAMAGE]`, death saves, etc.
- **Combat & Rules**: Full D&D 5e-inspired systems in `lib/game/combat.ts`, `lib/game/skills.ts`, `lib/game/spell-slots.ts`, monsters, conditions.
- **Billing/Quota**: `lib/billing/quota.ts` + Stripe via Better Auth. Free accounts get a daily turn allowance. Paid plans get a monthly allowance. Images and voice spend 2 units each. One-time turn packs bank extra units. Mature mode is age-gated and not sold.
- **Session Recovery**: `lib/storage.ts` + resume cards in the lobby. Works across refresh/close.
- **Frontend**: Mobile-first (bottom nav + drawers on small screens), fantasy typography (Cinzel + Crimson Text), decomposed `GameBoard` + HUD components.
- **Auth**: Better Auth (email + guest tokenized links today).

House rules and deliberate deviations from SRD are documented in `docs/GAME_RULES.md`.

## Branching & Release Path

1. Work on a feature branch (currently `overhaul/improvement-plan` for the big plan).
2. Open Vercel preview.
3. Apply any new migrations to the target Neon branch **before** code that depends on new tables/columns.
4. Run the full local gate above.
5. Promote to production only after all checks (including e2e smoke) are green.

## Observability

Sentry is wired on server + client (see `sentry.*.config.ts`, `instrumentation.ts`, and the `withSentryConfig` wrapper).

Set `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` (and optionally `SENTRY_ORG` / `SENTRY_PROJECT` for source map uploads).

## Learn More

- [Next.js Docs](https://nextjs.org/docs)
- [Better Auth](https://www.better-auth.com/)
- [Sentry Next.js](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [v0](https://v0.app/docs)

---

<a href="https://v0.app/chat/api/kiro/clone/Jameyer0704/v0-dungeons-and-dragons-game" alt="Open in Kiro"><img src="https://pdgvvgmkdvyeydso.public.blob.vercel-storage.com/open%20in%20kiro.svg?sanitize=true" /></a>
