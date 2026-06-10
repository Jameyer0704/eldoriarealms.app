# Auth + Stripe Subscription Billing — Design

Date: 2026-06-09
Status: Approved for implementation (user-directed, autonomous session)

## Goal

1. Real sign-up/login so games nest under player accounts (today: anonymous cookie users only).
2. Monthly Stripe subscriptions to fund AI costs: Basic $9, Medium $20, Advanced $30, Max $100.

## Context

- Next.js 16 App Router, Drizzle + Neon (snake_case game tables), `better-auth` already a dependency with its four tables (`user`, `session`, `account`, `verification`) defined in `lib/db/schema.ts` (camelCase, per Better Auth defaults).
- All identity flows through `lib/auth.ts` (`getUserId`, `getCurrentUser`, `requireAuth`, `getUserName`, `setUserName`) — ~50 call sites in server actions/routes use only these helpers.
- Games already nest: `game_sessions.owner_user_id`, `players.user_id`.

## Approaches considered

1. **Better Auth + @better-auth/stripe plugin (chosen).** Dependency already present; schema tables already present; official Stripe plugin handles customer creation, checkout, webhook, and a `subscription` table. Minimal blast radius via the `lib/auth.ts` seam.
2. Auth.js (NextAuth) v5 + hand-rolled Stripe. More code to own (webhook state machine), discards existing better-auth tables.
3. Auth0/Clerk hosted auth. External dependency + cost; overkill for this stage, and adult-content app risks ToS friction with hosted auth vendors too.

## Design

### Auth

- `lib/auth-server.ts`: `betterAuth()` instance — Drizzle adapter (`provider: "pg"`), `emailAndPassword: { enabled: true }`, Stripe plugin (below). Secret from `BETTER_AUTH_SECRET`.
- `app/api/auth/[...all]/route.ts`: `toNextJsHandler(auth)`.
- `lib/auth-client.ts`: `createAuthClient` from `better-auth/react` + Stripe client plugin (`subscription: true`).
- `lib/auth.ts` rewired, same exported API:
  - `getUserId()`: Better Auth session first; else existing anonymous-cookie flow (guests keep working; multiplayer invite links unaffected).
  - `getCurrentUser()`, `getUserName()`, `setUserName()` unchanged semantics.
  - New `getAuthSession()` / `isGuest()` helpers.
- **Guest claim**: server action `claimGuestGames()` — after sign-up/sign-in, reassigns `game_sessions.owner_user_id` and `players.user_id` from the anon cookie id to the account id, then clears anon cookies. Called from the auth UI on success.
- UI: `/login` and `/signup` pages (shared form component, Eldoria fantasy styling), account menu entry point on the lobby, `/account` page (profile, subscription status, billing portal link, sign out).

### Billing

- `@better-auth/stripe` plugin: `createCustomerOnSignUp: true`, `subscription.enabled` with 4 plans (`basic`, `medium`, `advanced`, `max`) whose `priceId`s come from env/config. Webhook mounted by plugin at `/api/auth/stripe/webhook`.
- New tables/columns (migration `010_auth_billing.sql`, idempotent):
  - `subscription` table (Better Auth Stripe plugin schema).
  - `user.stripeCustomerId` text column.
  - `ai_audit_log.user_id` text column (for usage metering).
- `lib/billing/plans.ts`: tier definitions — price, priceId, monthly AI-turn quota (Basic 500, Medium 1500, Advanced 4000, Max unlimited; free/guest 25 — all tunable constants).
- `lib/billing/quota.ts`: `getUserTier(userId)` (active subscription lookup), `checkAiQuota(userId)` (count `ai_audit_log` rows for current calendar month). Enforced where the DM AI is invoked in `game-engine-actions.ts`; over-quota returns a friendly upgrade prompt instead of narration.
- `/pricing` page: 4 tier cards; subscribe → `authClient.subscription.upgrade({ plan, successUrl, cancelUrl })` (Stripe Checkout); manage → billing portal via plugin.
- `scripts/create-stripe-products.mjs`: idempotent product/price creation using `STRIPE_SECRET_KEY` (lookup keys `eldoria_basic` etc.). Live price IDs recorded in `lib/billing/plans.ts` defaults, overridable via env.

### Secrets

- `STRIPE_SECRET_KEY` (restricted live key), `STRIPE_WEBHOOK_SECRET`, `BETTER_AUTH_SECRET` → `.env.local` (gitignored) + Vercel env vars. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is public by design. **Keys pasted in chat must be rotated by the owner.**

### Error handling

- Auth route errors surface via Better Auth's standard JSON; UI shows toast (sonner, already present).
- Webhook signature failures: 400 (plugin default). Missing env vars: auth instance constructed lazily-safe like `lib/db/index.ts` (build must pass without secrets in CI).
- Quota check fails open on DB error (log + allow) to avoid bricking gameplay.

### Testing

- Vitest: plans config invariants, quota math (month windowing, unlimited tier), guest-claim reassignment logic (mocked db).
- Existing suites must stay green; e2e smoke unaffected (guest path preserved).

## Risks

- **Stripe ToS**: adult content is a Stripe restricted business; live account may be terminated. Owner accepts; alternatives (CCBill/Segpay/Epoch) noted for the improvement plan.
- Restricted keys may lack permissions for product/webhook creation — fall back to dashboard steps documented in README.
- Better Auth tables may not exist in live Neon DB — migration creates IF NOT EXISTS.
