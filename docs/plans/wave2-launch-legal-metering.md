# Wave 2 — Legal Suite, AI Cost Metering, and Stripe Revenue Ledger

> **For the implementer:** REQUIRED: implement every batch in this file, in order, on branch `cursor/wave2-launch-legal-metering-d2c8`. One pass. Do not open a second PR. Do not modify this plan except to check boxes. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> This document is the spec. Product code, migrations, and tests are written by the implementation pass, not by the planning commit.

**Goal:** Ship the public-launch legal surface (18+ copy, full policy set, cookie consent, terms acceptance, JSON data export), a per-user AI cost ledger Wave 3 can sum in one query, and a Stripe revenue ledger with a pure net-profit function.

**Architecture:** One idempotent migration, `scripts/021_launch_legal_metering_ledger.sql`, adds nullable legal columns, additive AI-audit columns, and `billing_revenue_ledger`. Pure functions in `lib/` own copy rules, cookie prefs, cost math, export shape, and net profit. Database writes are thin and must not throw on the gameplay path. Webhook ledger writes may throw so Stripe retries, except a missing balance-transaction fee, which falls back to an estimate.

**Tech stack:** Next.js App Router, Drizzle ORM, Neon Postgres, Vitest, Better Auth Stripe plugin (`/api/auth/stripe/webhook`), existing `LegalShell`, existing `recordAiCall` in `lib/billing/quota.ts`.

## Global Constraints

- Mature Mode is **18+** in every user-facing string. Never write `21+`, `21 years`, or `21 or older` in UI copy.
- Mature Mode is **never** mentioned on `/pricing` or any billing/checkout copy (`app/pricing/**`, `components/billing/**`, `components/marketing/**`, `components/game/in-game-upgrade-modal.tsx`, `lib/billing/catalog.json`). Do not delete the internal tier feature key `"mature"` in `lib/billing/plans.ts`.
- Art-prompt age anchors stay. `formatGenderForPortrait` in `lib/game/character-meta.ts` (the three `clearly 21+` returns), `lib/art/direction.ts`, and `lib/art/canonical-characters.ts` (`adult 21+`) are not rendered and must not be edited.
- 90% of players are on iPhone Safari (375×667 through 430×932). Legal pages, the site footer, the cookie banner, and the export control use `min-h-11` (44px) targets, `pb-[max(0.75rem,env(safe-area-inset-bottom))]`, and must not cover the `/game` story viewport.
- Migration `021` is additive and idempotent. CI re-applies every `scripts/NNN_*.sql` file (`tests/scripts/migrations.test.ts` plus the `migrations` job in `.github/workflows/ci.yml`). No `$$` bodies, no `DO` blocks, every statement must succeed on a second run.
- Gameplay, auth, Stripe webhook signature checks, and live campaigns must keep working if this code deploys before or after the migration.
- Do not regress `fictionLimitViolation` in `app/actions/game-engine-actions.ts`. Do not change `kind` values that quota already counts: `turn`, `turn_followup`, `image`, `portrait`, `tts`.
- `ai_audit_log.kind` stays the quota dimension. New column `call_type` is the cost dimension. A memory update must use `kind = 'memory'` (quota ignores it) and `call_type = 'memory_update'`.
- Server TTS is off. `app/api/tts/route.ts` returns 410 and must not insert a cost row. On-device Web Speech API costs $0.
- Do not enable Stripe Tax, do not backfill historic AI cost, do not add an admin cost UI, a content-report queue, a k6 test, or a spend circuit breaker in this pass.
- Counsel-review notes live in file comments only. Never render a "draft" or "lawyer review" banner.

## Locked decisions

1. **One migration file** covers Batches 1–3: `scripts/021_launch_legal_metering_ledger.sql`. Do not also create 022/023/024.
2. **Do not duplicate existing audit columns.** `user_id`, `model_name`, `prompt_tokens`, `completion_tokens`, and `created_at` already exist. The TypeScript names `model`, `inputTokens`, and `outputTokens` map onto `model_name`, `prompt_tokens`, and `completion_tokens`.
3. **Money unit for AI cost:** `estimated_cost_microcents` is a `bigint`. **1 USD = 100,000,000 microcents. 1 cent = 1,000,000 microcents.** `getUserMonthlyAiCostCents` returns integer cents via `Math.round(sumMicrocents / 1_000_000)`. The roadmap name `cost_usd_micros` is not a column. Wave 3 must call `getUserMonthlyAiCostCents`.
4. **Historic rows stay at cost 0.** No backfill. Months before this deploy report zero AI COGS.
5. **`action_hash` NOT NULL is the production `ai_call_metering_failed` bug.** `scripts/005_overhaul_foundation.sql` created `action_hash TEXT NOT NULL`. `recordAiCall` inserts `null` whenever the caller omits `actionHash` (`app/api/generate-scene/route.ts`, `app/api/generate-portrait/route.ts`, opening `recordAiCall` in `app/actions/game-engine-actions.ts` around line 1575). Postgres rejects the row, `lib/billing/quota.ts` logs `ai_call_metering_failed`, and the call never counts. The direct insert in `processPlayerAction` (around line 766) does set a hash, so turns that go through that insert are not this bug. Secondary cause: `user_id` FK `23503` when the user row is already gone. Fix both in code so a deploy before the migration still inserts.
6. **Revenue table name** is `billing_revenue_ledger`, not `revenue_ledger`. Idempotency key is unique `stripe_event_id` (redelivery). `stripe_object_id` is indexed and not unique, because one charge can have several refund events.
7. **Dispute fees** are `stripe_fee_cents` on dispute rows, not a separate `event_type`. `event_type` is only `charge | refund | dispute_opened | dispute_won | dispute_lost`.
8. **Card-fee fallback** is integer half-up: `Math.floor((grossCents * 29 + 500) / 1000) + 30`, stored with `fee_estimated = true`. Hero $45 (4500 cents) → 161 cents. The roadmap's $1.605 is the unrounded 2.9% + $0.30; the ledger stores cents.
9. **Phase 4 age-assurance rewrite is out of scope.** `MATURE_MIN_AGE` is already 18 and `isAdultAccount()` already gates mature routes. Do not add `content_reports` or an admin queue.
10. **Phase 5 export is a JSON download**, not an emailed zip. Deletion already exists; do not rewrite the delete hook.
11. **Phase 7 in this wave** is `GET /api/health` plus a header allowlist. No Content-Security-Policy. A CSP here would break Stripe.js, Safari, and blob/data art.
12. **Analytics default is off.** Essential cookies stay on. Vercel Analytics and Sentry Replay mount only after an explicit analytics opt-in. Sentry error events stay on and are disclosed as essential. Global Privacy Control forces analytics off.
13. **Footer and cookie banner are omitted on `/game` and `/game/*`.** Players set cookie prefs from the lobby, account, pricing, or legal pages.
14. **Subprocessors actually in this repo** (do not add Anthropic; `@ai-sdk/anthropic` is an unused dependency):
    - xAI — `lib/ai/provider.ts`, `@ai-sdk/xai`, `XAI_API_KEY`. Models `grok-4.20-0309-non-reasoning`, `grok-3-mini`, and the configured `grok-imagine-image` id.
    - OpenRouter — `OPENROUTER_API_KEY`, `lib/ai/openrouter-image.ts`. Routes mature narration, PG-13 failover, summaries, and images.
    - Venice / Dolphin — model id `cognitivecomputations/dolphin-mistral-24b-venice-edition` **via OpenRouter**, not a direct Venice API. Also via OpenRouter: `mistralai/mistral-nemo`, `deepseek/deepseek-v4-flash`, `meta-llama/llama-3.1-8b-instruct`, `google/gemini-2.5-flash-image`.
    - Neon Postgres — `@neondatabase/serverless`, `lib/db/index.ts`.
    - Vercel (hosting) and Vercel Analytics — `@vercel/analytics` in `app/layout.tsx`.
    - Stripe — `stripe`, `@better-auth/stripe`, `@stripe/stripe-js`. Webhook path `/api/auth/stripe/webhook`.
    - Resend — `lib/email.ts` POSTs `https://api.resend.com/emails`. There is no `resend` npm dependency.
    - Sentry — `@sentry/nextjs`, `sentry.client.config.ts` (replay is on today), tunnel route `/monitoring`.

## File map

**Create**

- `scripts/021_launch_legal_metering_ledger.sql`
- `lib/legal/versions.ts`
- `lib/legal/cookie-prefs.ts`
- `lib/legal/acceptance-state.ts`
- `lib/security/launch-headers.mjs`
- `lib/security/postgres-error.ts`
- `lib/build-info.ts`
- `lib/account/export-data.ts`
- `lib/billing/ai-cost-rates.ts`
- `lib/billing/ai-cost-query.ts`
- `lib/billing/net-profit.ts`
- `lib/billing/revenue-ledger-math.ts`
- `lib/billing/revenue-ledger.ts`
- `lib/billing/stripe-client.ts`
- `components/legal/site-footer.tsx`
- `components/legal/cookie-banner.tsx`
- `components/legal/cookie-preferences-dialog.tsx`
- `components/legal/analytics-gate.tsx`
- `components/legal/terms-reaccept-dialog.tsx`
- `app/cookies/page.tsx`
- `app/acceptable-use/page.tsx`
- `app/dmca/page.tsx`
- `app/ai-disclosure/page.tsx`
- `app/sitemap.ts`
- `app/api/account/export/route.ts`
- `app/api/health/route.ts`
- `tests/lib/copy-lint.test.ts`
- `tests/legal/cookie-prefs.test.ts`
- `tests/legal/acceptance-state.test.ts`
- `tests/account/export-data.test.ts`
- `tests/billing/ai-cost-rates.test.ts`
- `tests/billing/record-ai-call.test.ts`
- `tests/billing/net-profit.test.ts`
- `tests/billing/revenue-ledger-math.test.ts`
- `tests/security/launch-headers.test.ts`
- `tests/security/postgres-error.test.ts`

**Modify**

- `lib/db/schema.ts` — legal columns, audit columns, `billingRevenueLedger`
- `lib/billing/quota.ts` — `recordAiCall` never throws; always sends `action_hash`; writes cost columns; falls back if columns are missing
- `app/actions/game-engine-actions.ts` — route the line-766 insert through `recordAiCall`; stamp cost after the DM call; meter memory attempts; do not touch `fictionLimitViolation`
- `app/actions/auth-actions.ts` — `recordLegalAcceptance`; comment at the adult-status note says 18+
- `lib/ai/story-memory-updater.ts` — return usage attempts
- `lib/ai/provider.ts` — no behavior change; rates file imports the model id constants
- `app/api/generate-scene/route.ts` and `app/api/generate-portrait/route.ts` — pass tokens/cost/status into `recordAiCall`; keep `kind` as `image` or `portrait`
- `app/pricing/pricing-client.tsx` — delete the Mature Mode sentence
- `app/terms/page.tsx`, `app/privacy/page.tsx`, `app/refunds/page.tsx`, `app/content-policy/page.tsx`
- `components/legal/legal-shell.tsx`
- `components/onboarding.tsx`, `app/account/account-client.tsx`, `app/account/page.tsx`
- `components/game-board.tsx` — comment only, line ~721
- `components/game-lobby.tsx`, `components/auth/auth-form.tsx`
- `components/home-page-client.tsx`, `app/page.tsx`
- `app/forgot-password/page.tsx`, `app/reset-password/page.tsx`
- `app/layout.tsx`, `sentry.client.config.ts`
- `app/api/version/route.ts`
- `next.config.mjs`
- `lib/auth-server.ts` — construct Stripe via `getStripeClient()`
- `lib/billing/processor.ts` — call the ledger writer
- `lib/game/character-meta.ts` — `buildRomancePreferenceGuidance` only (18+)
- `scripts/create-stripe-webhook.mjs` — add `charge.dispute.closed`
- `tests/billing/processor-events.test.ts` — mock the ledger module
- `README.md` — the one `21+` product sentence
- `docs/RUNBOOKS.md` — migration name, health URL, dispute.closed dashboard step, counsel still required

**Do not modify:** `lib/art/direction.ts`, `lib/art/canonical-characters.ts`, `formatGenderForPortrait`, `lib/billing/plans.ts` feature key `"mature"`, `app/api/tts/route.ts` response body (leave the 410), age-gate logic in `lib/auth/adult-status.ts`.

---

## Task 0: Migration 021 and Drizzle schema

**Files:**

- Create: `scripts/021_launch_legal_metering_ledger.sql`
- Modify: `lib/db/schema.ts` (`user` table after `turnCredits`; `aiAuditLog` after `completion_tokens`; new table after `billingEvents`)
- Test: existing `tests/scripts/migrations.test.ts` (must stay green; do not weaken it)

**Interfaces produced:**

- Table `"user"` columns `"termsAcceptedAt"` timestamp null, `"termsVersion"` text null, `"privacyVersion"` text null. Better Auth uses camelCase quoted identifiers. Do not rename `emailVerified` or other existing columns.
- `ai_audit_log` new columns: `provider varchar(32) NOT NULL DEFAULT 'unknown'`, `call_type varchar(32) NOT NULL DEFAULT 'other'`, `estimated_cost_microcents bigint NOT NULL DEFAULT 0`, `status varchar(16) NOT NULL DEFAULT 'ok'`.
- `billing_revenue_ledger` as in the SQL below.

- [ ] **Step 1: Add the migration file exactly**

```sql
-- 021_launch_legal_metering_ledger.sql
-- Legal acceptance, AI cost columns, Stripe revenue ledger.
-- Idempotent: CI applies this file twice (see .github/workflows/ci.yml).
-- No dollar quotes. Gameplay must survive this file landing before or after the code.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "termsAcceptedAt" timestamp;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "termsVersion" text;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "privacyVersion" text;

-- 005 created action_hash TEXT NOT NULL. recordAiCall inserts NULL for
-- images, portraits, and the opening turn. DROP NOT NULL is safe to re-run.
ALTER TABLE ai_audit_log ALTER COLUMN action_hash DROP NOT NULL;

ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS provider varchar(32) NOT NULL DEFAULT 'unknown';
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS call_type varchar(32) NOT NULL DEFAULT 'other';
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS estimated_cost_microcents bigint NOT NULL DEFAULT 0;
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS status varchar(16) NOT NULL DEFAULT 'ok';

ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_call_type_check;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_call_type_check
  CHECK (call_type IN ('dm_turn', 'memory_update', 'portrait', 'scene_art', 'tts', 'other'));

ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_status_check;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_status_check
  CHECK (status IN ('ok', 'error', 'blocked'));

-- Quota index ai_audit_log_user_month_idx (user_id, created_at) already exists
-- from migration 010. Do not add a second copy.

CREATE TABLE IF NOT EXISTS billing_revenue_ledger (
  id text PRIMARY KEY,
  stripe_event_id text NOT NULL UNIQUE,
  stripe_object_id text NOT NULL,
  user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  gross_cents integer NOT NULL,
  tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  net_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  stripe_invoice_id text,
  stripe_payment_intent_id text,
  fee_estimated boolean NOT NULL DEFAULT false,
  occurred_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT billing_revenue_ledger_event_type_check
    CHECK (event_type IN ('charge', 'refund', 'dispute_opened', 'dispute_won', 'dispute_lost'))
);

CREATE INDEX IF NOT EXISTS billing_revenue_ledger_object_idx
  ON billing_revenue_ledger (stripe_object_id);
CREATE INDEX IF NOT EXISTS billing_revenue_ledger_user_occurred_idx
  ON billing_revenue_ledger (user_id, occurred_at);

INSERT INTO schema_migrations (id)
VALUES ('021_launch_legal_metering_ledger')
ON CONFLICT (id) DO NOTHING;
```

`CREATE TABLE IF NOT EXISTS` does not add the CHECK on a second run, and the CHECK is inside the create so a re-apply does not `ADD CONSTRAINT` again. Do not emit a second `ADD CONSTRAINT` for that table.

- [ ] **Step 2: Mirror it in Drizzle**

On `user`, after `turnCredits`:

```ts
termsAcceptedAt: timestamp('termsAcceptedAt'),
termsVersion: text('termsVersion'),
privacyVersion: text('privacyVersion'),
```

On `aiAuditLog`, after `completion_tokens`:

```ts
provider: varchar('provider', { length: 32 }).notNull().default('unknown'),
call_type: varchar('call_type', { length: 32 }).notNull().default('other'),
estimated_cost_microcents: bigint('estimated_cost_microcents', { mode: 'number' }).notNull().default(0),
status: varchar('status', { length: 16 }).notNull().default('ok'),
```

Import `bigint` from `drizzle-orm/pg-core`. `mode: 'number'` is safe: a user's cost stays under `Number.MAX_SAFE_INTEGER`.

New table, column style mixed to match neighbors (`user_id` snake, matching `packPurchases`):

```ts
export const billingRevenueLedger = pgTable('billing_revenue_ledger', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  stripeEventId: text('stripe_event_id').notNull().unique(),
  stripeObjectId: text('stripe_object_id').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(),
  grossCents: integer('gross_cents').notNull(),
  taxCents: integer('tax_cents').notNull().default(0),
  stripeFeeCents: integer('stripe_fee_cents').notNull().default(0),
  netCents: integer('net_cents').notNull(),
  currency: text('currency').notNull().default('usd'),
  stripeInvoiceId: text('stripe_invoice_id'),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  feeEstimated: boolean('fee_estimated').notNull().default(false),
  occurredAt: timestamp('occurred_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

- [ ] **Step 3: Run the migration hygiene test**

Run: `npx vitest run tests/scripts/migrations.test.ts`

Expected: PASS. The new file is `021_...sql`, number 21 follows 20, and the file contains no `$$`.

- [ ] **Step 4: Commit**

```bash
git add scripts/021_launch_legal_metering_ledger.sql lib/db/schema.ts
git commit -m "feat: add idempotent legal, AI cost, and revenue ledger schema"
```

---

# Batch 1 — 18+ copy, legal suite, consent, data export

### Task 1: Copy sweep and regression test

**Files:**

- Modify: `app/pricing/pricing-client.tsx` (the paragraph around the current line 151)
- Modify: `app/terms/page.tsx` (eligibility and billing paragraphs)
- Modify: `components/onboarding.tsx` (tutorial string ~line 182 and the amber note ~line 545)
- Modify: `app/account/account-client.tsx` (~line 415)
- Modify: `lib/game/character-meta.ts` `buildRomancePreferenceGuidance` only
- Modify: `components/game-board.tsx` comment that says `21+ confirmation`
- Modify: `app/actions/auth-actions.ts` comment that says `21+ attestation`
- Modify: `README.md` sentence `Mature mode (21+, off by default)`
- Test: `tests/lib/copy-lint.test.ts`

**Interfaces:** none. Later legal pages must satisfy the same test.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { formatGenderForPortrait, buildRomancePreferenceGuidance } from "@/lib/game/character-meta"
import type { CharacterMeta } from "@/lib/game/character-meta"

const root = process.cwd()

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

function walk(rel: string): string[] {
  const abs = path.join(root, rel)
  if (!fs.existsSync(abs)) return []
  const stat = fs.statSync(abs)
  if (stat.isFile()) return [rel]
  return fs.readdirSync(abs).flatMap((name) => walk(path.join(rel, name)))
}

const PRICING_SURFACES = [
  ...walk("app/pricing"),
  ...walk("components/billing"),
  ...walk("components/marketing"),
  "components/game/in-game-upgrade-modal.tsx",
  "lib/billing/catalog.json",
].filter((rel) => /\.(tsx|ts|json)$/.test(rel))

const USER_FACING_AGE_COPY = [
  "app/terms/page.tsx",
  "app/privacy/page.tsx",
  "app/refunds/page.tsx",
  "app/content-policy/page.tsx",
  "app/cookies/page.tsx",
  "app/acceptable-use/page.tsx",
  "app/dmca/page.tsx",
  "app/ai-disclosure/page.tsx",
  "app/account/account-client.tsx",
  "app/account/page.tsx",
  "components/onboarding.tsx",
  "components/auth/auth-form.tsx",
  "components/legal/legal-shell.tsx",
  "components/legal/site-footer.tsx",
  "components/legal/cookie-banner.tsx",
  "components/legal/cookie-preferences-dialog.tsx",
  "components/legal/terms-reaccept-dialog.tsx",
  "README.md",
]

describe("launch copy", () => {
  it("never mentions mature mode or nsfw on pricing or billing surfaces", () => {
    for (const rel of PRICING_SURFACES) {
      expect(read(rel), rel).not.toMatch(/mature|nsfw/i)
    }
  })

  it("never says 21+ in user-facing legal, account, or onboarding copy", () => {
    const banned = /21\+|21 years|21 or older/
    for (const rel of USER_FACING_AGE_COPY) {
      if (!fs.existsSync(path.join(root, rel))) continue
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps unrendered portrait age anchors", () => {
    const meta = { gender: "woman" } as CharacterMeta
    expect(formatGenderForPortrait({ ...meta, gender: "woman" })).toContain("clearly 21+")
    expect(formatGenderForPortrait({ ...meta, gender: "man" })).toContain("clearly 21+")
    expect(formatGenderForPortrait({ ...meta, gender: "nonbinary" })).toContain("clearly 21+")
    const guidance = buildRomancePreferenceGuidance(
      { loveInterest: "women" } as CharacterMeta,
      true,
    )
    expect(guidance).not.toMatch(/21\+/)
    expect(guidance).toMatch(/18\+/)
  })
})
```

If `CharacterMeta` requires more fields, pass a full object that already typechecks against the interface in `lib/game/character-meta.ts`. Do not use `any`. The pricing test must fail today on `app/pricing/pricing-client.tsx` because that file contains `Mature Mode`.

- [ ] **Step 2: Run the test and confirm the pricing assertion fails**

Run: `npx vitest run tests/lib/copy-lint.test.ts`

Expected: FAIL on `app/pricing/pricing-client.tsx` matching `mature`. Files that do not exist yet are skipped by `existsSync` and must not fail the run. After Task 2 creates them, they are scanned.

- [ ] **Step 3: Apply the copy edits**

In `app/pricing/pricing-client.tsx`, delete the paragraph that begins `Mature Mode stays free`. Replace it with exactly:

```tsx
<p className="text-xs text-muted-foreground/80 max-w-lg mx-auto">
  Plans are for turns, art, voice, and library space.
</p>
```

`app/terms/page.tsx` eligibility paragraph becomes: "You must be at least 13 years old to use the Service, and at least 18 years old to enable Mature Mode. Mature content requires an attested date of birth on your account."

Billing paragraph ending becomes: "Mature Mode is not a paid feature and is not sold. It is free, off by default, and limited to accounts with a date of birth showing the player is 18 or older."

`components/onboarding.tsx` tutorial sentence: replace `21 or older` with `18 or older`. Amber note: "Mature mode is explicit romance. Every character is a consenting adult aged 18 or older."

`app/account/account-client.tsx`: "Mature content requires an attested date of birth showing you are 18 or older. This can only be set once."

`buildRomancePreferenceGuidance`: replace every `21+` in those four strings with `18+`. Leave `formatGenderForPortrait` untouched.

`components/game-board.tsx` comment: `asks for an 18+ confirmation`.

`app/actions/auth-actions.ts` comment: `18+ attestation`.

`README.md`: `Mature mode (18+, off by default)`.

Search `app/` and `components/` for `21+` after the edit. Remaining hits may only be the portrait anchors and art files listed in Global Constraints, plus comments you already rewrote. Do not "fix" those anchors.

- [ ] **Step 4: Re-run the copy test**

Run: `npx vitest run tests/lib/copy-lint.test.ts tests/billing/plans.test.ts`

Expected: PASS. `plans.test.ts` already asserts catalog blurbs do not advertise mature mode. Leave that test as it is.

- [ ] **Step 5: Commit**

```bash
git add tests/lib/copy-lint.test.ts app/pricing/pricing-client.tsx app/terms/page.tsx components/onboarding.tsx app/account/account-client.tsx lib/game/character-meta.ts components/game-board.tsx app/actions/auth-actions.ts README.md
git commit -m "fix: make user-facing age copy 18+ and remove mature mode from pricing"
```

### Task 2: Legal pages, versions, footer, sitemap

**Files:**

- Create: `lib/legal/versions.ts`
- Create: `components/legal/site-footer.tsx`
- Create: `app/cookies/page.tsx`, `app/acceptable-use/page.tsx`, `app/dmca/page.tsx`, `app/ai-disclosure/page.tsx`, `app/sitemap.ts`
- Modify: `components/legal/legal-shell.tsx`, the four existing legal pages, `components/game-lobby.tsx`, `app/account/page.tsx`, `components/auth/auth-form.tsx`, `app/forgot-password/page.tsx`, `app/reset-password/page.tsx`
- Test: `tests/lib/copy-lint.test.ts` (already written; new pages must pass it)

**Interfaces produced:**

```ts
export const LEGAL_EFFECTIVE_DATE = "December 13, 2026"
export const LEGAL_VERSIONS = {
  terms: "2026-12-13",
  privacy: "2026-12-13",
  cookies: "2026-12-13",
} as const
export type LegalDoc = keyof typeof LEGAL_VERSIONS
```

```ts
export function SiteFooter(): JSX.Element
```

`LegalShell` props become `{ title: string; effective: string; children: React.ReactNode }`. Render `Effective {effective}` instead of `Last updated {updated}`. Update every existing caller to pass `effective={LEGAL_EFFECTIVE_DATE}`.

- [ ] **Step 1: Add versions and the shell comment**

Every new or rewritten legal page file starts with:

```tsx
/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
```

- [ ] **Step 2: Rewrite the four existing policies**

Keep `LegalShell` and the current visual classes. Required sections and facts:

**Terms** (`/terms`): Eligibility (13+, 18+ for Mature Mode). Accounts and guest play. Subscriptions: Adventurer $22, Hero $45, Legend $72, Sovereign $120 per month; annual billing charges 10 months; Torchlight pack $6; 12 free AI turns per UTC day. Plans renew until cancelled from Account. Mature Mode is not sold. Link Acceptable Use, Content Policy, Refunds, AI Disclosure. AI narration may be wrong. Players own the text they type; Eldoria owns the service; generated narration and art are licensed to the player for personal use. We may suspend accounts that break the rules. Service is "as is"; no indirect damages to the extent the law allows. Governing law: "These Terms are governed by the laws that apply where the operator of Eldoria is established." Do not invent a state or a street address. Changes: continued play after the effective date of a new `LEGAL_VERSIONS.terms` is acceptance, and signed-in players are asked to confirm on the lobby or account page. Contact `support@eldoria.app`.

**Privacy** (`/privacy`): Account data (email, name, password hash, optional date of birth, terms acceptance time and policy version). Gameplay (characters, sessions, story memory). Billing (Stripe customer id, subscription status, pack purchases; card numbers never touch Eldoria). AI metering (model, token counts, estimated cost). Cookies (link `/cookies`). Subprocessor table with every entry in Locked decision 14, including the OpenRouter model vendors by name. Retention: finished-session events pruned after 30 days by `app/api/cron/cleanup`; account deletion cascades games and characters; `ai_audit_log.user_id` is set null and the row is kept for accounting; `billing_revenue_ledger` rows are kept with `user_id` set null. Legal bases: contract (the game and billing), legitimate interests (security, metering), consent (analytics cookies, date of birth for Mature Mode). CCPA/CPRA: we do not sell or share personal information; a "Do Not Sell or Share" line that says we do not. Children: the service is not directed at children under 13. International transfers: processors may store data in the United States. Rights: access via "Download my data" on Account, deletion on Account, email `privacy@eldoria.app`. Do not promise a 30-day SLA form that this wave does not build. Say privacy requests by email are answered within 30 days.

**Refunds** (`/refunds`): Keep the current cancellation, refund, turn-pack, and failed-payment meaning. Add a disputes section: contact `billing@eldoria.app` before a chargeback; a lost dispute or refund reverses the turns from that pack; the revenue ledger records the refund or dispute. 18+ only if age is mentioned; do not mention Mature Mode next to a price. The page may say plans pay for turns, images, and on-device voice.

**Content policy** (`/content-policy`): Keep the current 18+ rules, the two hard limits (no minors in sexual or romantic content, no real people), and the "not sold" payments section. Add links to Terms, Acceptable Use, and AI Disclosure. Change `updated` to `effective={LEGAL_EFFECTIVE_DATE}`.

- [ ] **Step 3: Add the four new pages**

Use `LegalShell`. No Mature Mode mention is required on cookies, DMCA, or AI disclosure except AI disclosure explaining that Mature Mode prompts go to the OpenRouter route. None of these pages may contain `21+`.

**`/cookies`:** Essential cookies always on: Better Auth session cookie, `eldoria_user_id`, `eldoria_user_name` (`lib/auth.ts`), `eldoria_cookie_prefs`. Essential storage: `eldoria_onboarding_complete` in localStorage. Essential diagnostics: Sentry error events (not replay). Optional, off until opt-in: Vercel Analytics and Sentry Replay. No advertising cookies. Global Privacy Control is treated as a rejection of analytics. Affiliate cookie `eld_ref` does not exist yet; do not document it as present. Contact `privacy@eldoria.app`.

**`/acceptable-use`:** No scraping of AI routes, no quota evasion, no bypassing the age gate, no illegal content, no sexual content involving anyone under 18, no real people. Link Content Policy. We may suspend accounts. Contact `support@eldoria.app`.

**`/dmca`:** Designated contact `dmca@eldoria.app`. A notice needs the signature, the work, the URL, contact info, a good-faith statement, and an accuracy statement under penalty of perjury. We remove or disable material that a complete notice identifies, and we may terminate repeat infringers. Counter-notice contact is the same mailbox. Do not invent a street address or a Copyright Office registration number. The file comment says counsel must register a designated agent before launch.

**`/ai-disclosure`:** Stories, scene images, and portraits are generated by AI. There is no human dungeon master. Output can be wrong. PG-13 narration is sent to xAI. Mature narration is sent to OpenRouter (Venice/Dolphin model, Mistral fallback). Story-memory updates go to xAI or, on failover, OpenRouter Llama. Scene and portrait images go to OpenRouter (Gemini image model). Voice playback uses the phone's own speech synthesizer; Eldoria does not send narration to a paid TTS vendor. Prompts should not contain secrets. Link Privacy and Content Policy.

- [ ] **Step 4: Site footer**

`components/legal/site-footer.tsx` is a server component. It renders a `<footer>` with `className="mt-10 border-t border-primary/15 px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"`. Links are `text-xs text-muted-foreground`, wrapped with `gap-x-4 gap-y-2`, each link `inline-flex items-center min-h-11`. Labels and hrefs:

| Label | href |
|---|---|
| Terms | /terms |
| Privacy | /privacy |
| Cookies | /cookies |
| Acceptable Use | /acceptable-use |
| Content Policy | /content-policy |
| Refunds | /refunds |
| DMCA | /dmca |
| AI Disclosure | /ai-disclosure |
| Pricing | /pricing |
| Account | /account |

Plus a button `type="button"` labeled `Cookie Preferences` with the same min height, `onClick` omitted here because the footer is a server component. Put the button in a tiny client child `components/legal/cookie-preferences-button.tsx` that dispatches `new CustomEvent("eldoria-open-cookie-prefs")`. The footer must not contain the words mature, nsfw, or 21.

Mount `<SiteFooter />` as the last child of:

- `components/game-lobby.tsx`, under the existing guest/signup sentence (keep that sentence)
- `app/pricing/pricing-client.tsx`, inside the page wrapper
- `app/account/page.tsx`, inside the page wrapper
- `components/auth/auth-form.tsx`, after the form card
- `app/forgot-password/page.tsx` and `app/reset-password/page.tsx`, after the card
- `components/legal/legal-shell.tsx`, replacing the old `LEGAL_LINKS` nav so links are not duplicated

Do not import `SiteFooter` from `app/game/[sessionId]/layout.tsx`, `components/game-board.tsx`, or any component that only renders inside an active story.

- [ ] **Step 5: Sitemap**

`app/sitemap.ts` exports a default function returning `MetadataRoute.Sitemap` for `/`, `/pricing`, `/login`, `/signup`, `/terms`, `/privacy`, `/cookies`, `/acceptable-use`, `/content-policy`, `/refunds`, `/dmca`, `/ai-disclosure`. Use `process.env.BETTER_AUTH_URL` when set, otherwise `https://eldoria.app`. Do not list `/game` or `/account`.

- [ ] **Step 6: Run copy lint and typecheck the new pages**

Run: `npx vitest run tests/lib/copy-lint.test.ts && npx tsc --noEmit --pretty false`

Expected: copy lint PASS. Fix any type error this task introduced before continuing. `tsc` may already report unrelated errors; only fix errors in files this task touched.

- [ ] **Step 7: Commit**

```bash
git add lib/legal/versions.ts components/legal app/cookies app/acceptable-use app/dmca app/ai-disclosure app/sitemap.ts app/terms app/privacy app/refunds app/content-policy components/game-lobby.tsx app/pricing/pricing-client.tsx app/account/page.tsx components/auth/auth-form.tsx app/forgot-password/page.tsx app/reset-password/page.tsx
git commit -m "feat: publish the launch legal pages and site footer"
```

### Task 3: Cookie consent and terms acceptance

**Files:**

- Create: `lib/legal/cookie-prefs.ts`, `lib/legal/acceptance-state.ts`, `lib/security/postgres-error.ts`, `components/legal/cookie-banner.tsx`, `components/legal/cookie-preferences-dialog.tsx`, `components/legal/analytics-gate.tsx`, `components/legal/terms-reaccept-dialog.tsx`
- Modify: `app/layout.tsx`, `sentry.client.config.ts`, `components/auth/auth-form.tsx`, `app/actions/auth-actions.ts`, `app/page.tsx`, `components/home-page-client.tsx`, `components/game-lobby.tsx`, `app/account/page.tsx`, `app/account/account-client.tsx`
- Test: `tests/legal/cookie-prefs.test.ts`, `tests/legal/acceptance-state.test.ts`, `tests/security/postgres-error.test.ts`

**Interfaces produced:**

```ts
export const COOKIE_PREFS_NAME = "eldoria_cookie_prefs"
export interface CookiePrefs {
  v: 1
  analytics: boolean
}
export function parseCookiePrefs(raw: string | null): CookiePrefs | null
export function serializeCookiePrefs(prefs: CookiePrefs): string
/** GPC forces analytics off even when the stored choice is true. */
export function analyticsAllowed(prefs: CookiePrefs | null, globalPrivacyControl: boolean): boolean
```

```ts
export type LegalAcceptanceStatus = "unavailable" | "current" | "required"
export function legalAcceptanceState(input: {
  columnAvailable: boolean
  termsVersion: string | null
  privacyVersion: string | null
  currentTerms: string
  currentPrivacy: string
}): LegalAcceptanceStatus
```

```ts
export function postgresErrorCode(err: unknown): string | null
```

`recordLegalAcceptance` in `app/actions/auth-actions.ts` returns `Promise<{ ok: true } | { ok: false }>`. It updates the signed-in user's `termsAcceptedAt`, `termsVersion`, and `privacyVersion` from `LEGAL_VERSIONS`. On Postgres `42703` it logs `legal_acceptance_column_missing` and returns `{ ok: true }` so signup is not blocked. Any other error returns `{ ok: false }` and does not throw.

- [ ] **Step 1: Write the failing unit tests**

`parseCookiePrefs(null)` is null. `parseCookiePrefs` of the serialize round-trip returns the same object. Garbage returns null. `analyticsAllowed(null, false)` is false. `analyticsAllowed({ v: 1, analytics: true }, false)` is true. `analyticsAllowed({ v: 1, analytics: true }, true)` is false.

`legalAcceptanceState` with `columnAvailable: false` is `"unavailable"`. Null versions with the column available is `"required"`. Matching versions is `"current"`. A stale terms version is `"required"`.

`postgresErrorCode` reads `code` on the error or on `error.cause`. It returns null for a plain `Error`.

- [ ] **Step 2: Implement the pure modules and confirm the tests pass**

Run: `npx vitest run tests/legal/cookie-prefs.test.ts tests/legal/acceptance-state.test.ts tests/security/postgres-error.test.ts`

Expected: PASS.

`postgresErrorCode` walks `cause` at most five times and accepts only a five-character SQLSTATE (`/^[0-9A-Z]{5}$/`).

- [ ] **Step 3: Banner, dialog, analytics gate**

`cookie-banner.tsx` and `cookie-preferences-dialog.tsx` are client components.

Storage: write both `document.cookie` (`${COOKIE_PREFS_NAME}=${encodeURIComponent(serializeCookiePrefs(prefs))}; Path=/; Max-Age=31536000; SameSite=Lax` plus `; Secure` when `location.protocol === "https:"`) and `localStorage.setItem(COOKIE_PREFS_NAME, serializeCookiePrefs(prefs))`. Read cookie first, then localStorage. After a write, dispatch `new CustomEvent("eldoria-cookie-prefs")`.

Banner rules:

- Return null when `pathname` is `/game` or starts with `/game/`.
- Return null when a stored pref exists and the dialog is closed.
- Otherwise a fixed bottom bar: `fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]`. Inner card `max-w-lg mx-auto`, not full-screen. Copy: "Eldoria uses essential cookies to keep you signed in. Analytics stay off unless you allow them." No mature-mode words.
- Three buttons, each `min-h-11 w-full sm:w-auto`: `Accept analytics`, `Reject analytics`, `Manage`. Equal visual weight (`variant="outline"` for all three, same classes). Accept writes `{ v: 1, analytics: true }`. Reject writes `{ v: 1, analytics: false }`. If `navigator.globalPrivacyControl === true`, Accept still stores `analytics: false` and the dialog explains that the browser sent Global Privacy Control.

Dialog: title "Cookie preferences". Essential row is a disabled checkbox that stays checked, label "Essential — always on". Analytics row is a real switch. Save writes prefs and closes. Listen for `eldoria-open-cookie-prefs` on `window` so the footer button opens it even on `/game`... The footer is not on `/game`. The listener may live in the banner component, which is mounted from the root layout even when the bar is hidden. On `/game` the bar stays hidden; the dialog opens only if something dispatches the event. Nothing on the story screen dispatches it.

`analytics-gate.tsx`: client component. `useState(false)`. On mount and on `eldoria-cookie-prefs`, set state from `analyticsAllowed(readPrefs(), navigator.globalPrivacyControl === true)`. When false, render null. When true, render `<Analytics />` from `@vercel/analytics/next`.

`app/layout.tsx`: replace `<Analytics />` with `<AnalyticsGate />`, and render `<CookieBanner />` next to it. Do not render a second `<Analytics />`.

`sentry.client.config.ts`: this file runs in the browser before React. Read `document.cookie` only when `typeof document !== "undefined"`. Parse with `parseCookiePrefs`. Call `analyticsAllowed(prefs, false)` because `navigator.globalPrivacyControl` may also be checked: if `typeof navigator !== "undefined" && navigator.globalPrivacyControl === true`, pass true. When analytics is not allowed, omit `Sentry.replayIntegration` and set `replaysSessionSampleRate: 0` and `replaysOnErrorSampleRate: 0`. Leave `Sentry.init` and the DSN in place so error events still send.

- [ ] **Step 4: Terms checkbox and re-accept**

Signup only (`components/auth/auth-form.tsx`, `mode === "signup"`): a row `min-h-11` with the existing `Checkbox` from `components/ui/checkbox.tsx`. Label: "I agree to the Terms of Service and Privacy Policy." The two titles are links to `/terms` and `/privacy`. Submit stays disabled until the box is checked. After `authClient.signUp.email` succeeds, `await recordLegalAcceptance()`. If it returns `{ ok: false }`, still continue into the app (non-blocking) and do not show a raw SQL error.

Do not add the checkbox to login.

`app/page.tsx` is already a server component. When `getAuthSession()` returns a user, read `termsVersion` and `privacyVersion`. On `42703`, treat the state as `"unavailable"`. Pass `legalStatus` into `HomePageClient` → `GameLobby`. When status is `"required"`, `GameLobby` renders `TermsReacceptDialog`. The dialog lists links to Terms and Privacy, one `min-h-11` button "I agree", and calls `recordLegalAcceptance`. It is not rendered from `/game`.

`app/account/page.tsx` does the same read and passes `legalStatus` into `AccountClient`, which renders the same dialog above the panels when status is `"required"`.

The read must be a small helper in `app/actions/auth-actions.ts` or `lib/legal/acceptance.ts` (`import "server-only"`). Select only the three new columns. Do not fail the whole lobby if the select throws `42703`.

- [ ] **Step 5: Tests and commit**

Run: `npx vitest run tests/legal tests/security/postgres-error.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

```bash
git add lib/legal lib/security/postgres-error.ts components/legal app/layout.tsx sentry.client.config.ts components/auth/auth-form.tsx app/actions/auth-actions.ts app/page.tsx components/home-page-client.tsx components/game-lobby.tsx app/account tests/legal tests/security/postgres-error.test.ts
git commit -m "feat: add cookie consent and record terms acceptance"
```

### Task 4: JSON data export

**Files:**

- Create: `lib/account/export-data.ts`, `app/api/account/export/route.ts`
- Modify: `app/account/account-client.tsx` (Danger Zone, beside Delete account)
- Test: `tests/account/export-data.test.ts`

**Interfaces produced:**

```ts
export interface AccountExport {
  exportedAt: string
  product: "eldoria"
  profile: {
    id: string
    name: string
    email: string
    emailVerified: boolean
    createdAt: string
    dateOfBirth: string | null
    termsAcceptedAt: string | null
    termsVersion: string | null
    privacyVersion: string | null
    turnCredits: number
  }
  characters: Array<{
    id: string
    sessionId: string
    characterName: string | null
    characterClass: string | null
    characterRace: string | null
    level: number
    location: string | null
  }>
  sessions: Array<{
    id: string
    name: string
    status: string
    contentMode: string | null
    createdAt: string
    storyMemory: Record<string, unknown> | null
  }>
  billing: {
    stripeCustomerId: string | null
    subscriptions: Array<{
      plan: string
      status: string
      periodEnd: string | null
      cancelAtPeriodEnd: boolean | null
    }>
    packPurchases: Array<{
      turns: number
      refunded: boolean
      createdAt: string
    }>
  }
}

export function buildAccountExport(input: {
  exportedAt: string
  profile: Record<string, unknown>
  characters: Array<Record<string, unknown>>
  sessions: Array<Record<string, unknown>>
  subscriptions: Array<Record<string, unknown>>
  packPurchases: Array<Record<string, unknown>>
}): AccountExport
```

`buildAccountExport` copies only the fields in `AccountExport`. A test fixture that also contains `password`, `accessToken`, `refreshToken`, `idToken`, `token`, `action_hash`, `invite_token`, `player_token`, and `image_url` must produce JSON that does not contain those keys or a data-URL value. Dates become ISO strings. Missing legal columns become null. `storyMemory` is the session's `story_memory` object or null. Do not include `game_events` rows.

- [ ] **Step 1: Write `tests/account/export-data.test.ts` for the strip behavior, implement `buildAccountExport`, and confirm PASS.**

- [ ] **Step 2: Route `GET /api/account/export`**

```ts
export const dynamic = "force-dynamic"
```

Use `getAuthSession()` from `lib/auth.ts`. No session → 401 `{ error: "Sign in required." }`. Guests have no Better Auth session, so they are rejected. That is intentional.

`checkRateLimit(`account-export:${userId}`, { limit: 5, windowSeconds: 3600 })`. When `allowed` is false → 429 `{ error: "Too many exports. Try again later." }`.

Load the signed-in user, their `players` rows, `game_sessions` they own, `subscription` rows where `referenceId` is the user, and `pack_purchases` for that user. Pass the rows through `buildAccountExport`. Respond with `NextResponse.json`, headers:

- `Cache-Control: no-store`
- `Content-Disposition: attachment; filename="eldoria-data.json"`

On an unexpected DB error, 500 `{ error: "Could not export data." }` with no SQL text and no connection string.

- [ ] **Step 3: Account button**

In the Danger Zone of `app/account/account-client.tsx`, a row `flex flex-col sm:flex-row gap-2` places `Download my data` beside `Delete account`. Both buttons `min-h-11`. Download calls `fetch("/api/account/export")`. Non-OK responses toast the JSON `error` string. OK responses:

```ts
const blob = await res.blob()
const url = URL.createObjectURL(blob)
const a = document.createElement("a")
a.href = url
a.download = "eldoria-data.json"
document.body.appendChild(a)
a.click()
a.remove()
URL.revokeObjectURL(url)
```

Do not navigate away. Do not change the delete flow.

- [ ] **Step 4: Test and commit**

Run: `npx vitest run tests/account/export-data.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

```bash
git add lib/account/export-data.ts app/api/account/export/route.ts app/account/account-client.tsx tests/account/export-data.test.ts
git commit -m "feat: add an authenticated JSON account export"
```

### Batch 1 acceptance

- Copy-lint passes. `/pricing` sources have no `mature` or `nsfw`. User-facing legal, account, and onboarding copy has no `21+`.
- `formatGenderForPortrait` still returns `clearly 21+`.
- `/terms`, `/privacy`, `/refunds`, `/content-policy`, `/cookies`, `/acceptable-use`, `/dmca`, `/ai-disclosure` render inside `LegalShell` with effective date December 13, 2026. Privacy names xAI, OpenRouter, Venice/Dolphin via OpenRouter, Neon, Vercel, Vercel Analytics, Stripe, Resend, and Sentry.
- Footer links those pages plus Cookie Preferences on lobby, pricing, account, auth, and legal pages. It is not mounted on the game story layout.
- Analytics script is not rendered until `analyticsAllowed` is true. Essential cookies are not switchable off. GPC forces analytics off.
- Signup can finish when `termsAcceptedAt` is missing (`42703` → `{ ok: true }`).
- `GET /api/account/export` is session-only, 5/hour, `no-store`, and the JSON builder drops secrets.
- iPhone layout: footer, banner, dialog buttons, and the export button are at least 44px tall and pad the bottom safe area. The banner is not rendered on `/game`.

---

# Batch 2 — Per-user AI cost metering

### Task 5: Rate table and monthly cost query

**Files:**

- Create: `lib/billing/ai-cost-rates.ts`, `lib/billing/ai-cost-query.ts`
- Test: `tests/billing/ai-cost-rates.test.ts`

**Interfaces produced:**

```ts
export const USD_MICROCENTS = 100_000_000
export const MICROCENTS_PER_CENT = 1_000_000

export type AiProvider = "xai" | "openrouter" | "none" | "unknown"
export type AiCallType = "dm_turn" | "memory_update" | "portrait" | "scene_art" | "tts" | "other"
export type AiCallStatus = "ok" | "error" | "blocked"

export interface AiCallCostInput {
  model: string
  callType: AiCallType
  inputTokens?: number
  outputTokens?: number
  /** Image rows pass 1. Text rows pass 0. */
  units?: number
}

/** Integer microcents. Never returns a float. Unknown text models use grok-4.20 rates. */
export function estimateAiCallCostMicrocents(input: AiCallCostInput): number

export function microcentsToCents(microcents: number): number
```

```ts
/** yearMonth is YYYY-MM in UTC. Throws if the string is not that shape. */
export async function getUserMonthlyAiCostCents(userId: string, yearMonth: string): Promise<number>
```

Rate table, integer microcents per 1,000,000 tokens. These match `lib/billing/cost.ts` and the comments in `lib/ai/provider.ts`:

| Model id | Input | Output | Per unit |
|---|---:|---:|---:|
| `grok-4.20-0309-non-reasoning` | 125000000 | 250000000 | 0 |
| `grok-3-mini` | 125000000 | 250000000 | 0 |
| `deepseek/deepseek-v4-flash` | 9000000 | 18000000 | 0 |
| `cognitivecomputations/dolphin-mistral-24b-venice-edition` | 20000000 | 90000000 | 0 |
| `mistralai/mistral-nemo` | 2900000 | 3000000 | 0 |
| `meta-llama/llama-3.1-8b-instruct` | 5000000 | 8000000 | 0 |
| `google/gemini-2.5-flash-image` | 0 | 0 | 3000000 |
| `grok-imagine-image` | 0 | 0 | 3000000 |

`grok-3-mini` is billed at the grok-4.20 token rates on purpose. `lib/billing/cost.ts` has no separate mini price. The model id is still stored on the row so a later table edit can recompute. Do not pretend the mini price is published here.

Match exact model id first. Then prefix: `grok-4` → grok-4.20 rates, `grok-3-mini` → mini row, `deepseek/` → deepseek row, `cognitivecomputations/dolphin` → dolphin row, `mistralai/mistral-nemo` → nemo row, `meta-llama/llama-3.1-8b` → llama row, `google/gemini-2.5-flash-image` → image unit. Anything else with `callType` `portrait` or `scene_art` uses the 3,000,000 unit rate. Any other unknown text model uses grok-4.20 token rates.

Formula, integers only:

```ts
function tokensToMicrocents(tokens: number, microcentsPerMillion: number): number {
  if (!Number.isFinite(tokens) || tokens <= 0 || microcentsPerMillion <= 0) return 0
  return Math.round((tokens * microcentsPerMillion) / 1_000_000)
}
```

`units` defaults to 0 for text and must be passed as 1 by image callers. `callType === "tts"` returns 0 regardless of tokens. Negative tokens count as 0.

`microcentsToCents` is `Math.round(microcents / 1_000_000)` for values `>= 0`.

`getUserMonthlyAiCostCents` parses `yearMonth` with `/^\d{4}-(0[1-9]|1[0-2])$/`. Start is `Date.UTC(year, monthIndex, 1)`. End is the next month. Query:

```sql
select coalesce(sum(estimated_cost_microcents), 0)::bigint as microcents
from ai_audit_log
where user_id = $userId
  and created_at >= $start
  and created_at < $end
```

Use Drizzle `sql` against `aiAuditLog`. Sum every status. Convert with `microcentsToCents`. This function may throw if the database is down. Callers in Wave 3 are crons, not the DM hot path. Do not call it from `recordAiCall`.

- [ ] **Step 1: Tests**

```ts
expect(estimateAiCallCostMicrocents({
  model: "grok-4.20-0309-non-reasoning",
  callType: "dm_turn",
  inputTokens: 8000,
  outputTokens: 200,
})).toBe(1_050_000) // $0.0105

expect(estimateAiCallCostMicrocents({
  model: "google/gemini-2.5-flash-image",
  callType: "scene_art",
  units: 1,
})).toBe(3_000_000)

expect(estimateAiCallCostMicrocents({
  model: "google/gemini-2.5-flash-image",
  callType: "tts",
  units: 1,
  inputTokens: 5000,
})).toBe(0)

expect(estimateAiCallCostMicrocents({
  model: "mistralai/mistral-nemo",
  callType: "dm_turn",
  inputTokens: 1_000_000,
  outputTokens: 0,
})).toBe(2_900_000)

expect(microcentsToCents(1_050_000)).toBe(1)
expect(microcentsToCents(500_000)).toBe(1)
expect(() => getUserMonthlyAiCostCents("user", "2026-13")).toThrow()
```

Import `XAI_INPUT_USD_PER_MILLION` from `lib/billing/cost.ts` and expect the grok-4.20 input rate to equal `Math.round(XAI_INPUT_USD_PER_MILLION * USD_MICROCENTS)`. Same for `XAI_OUTPUT_USD_PER_MILLION`, `VENICE_INPUT_USD_PER_MILLION`, `VENICE_OUTPUT_USD_PER_MILLION`, and `IMAGE_USD_EACH * USD_MICROCENTS` against the Gemini unit rate. That locks the table to the planning constants.

Do not hit the database in this test file. Export the SQL-building month bounds as `utcMonthRange(yearMonth: string): { start: Date; end: Date }` from `ai-cost-query.ts` and unit-test that `2026-12` starts at `2026-12-01T00:00:00.000Z` and ends at `2027-01-01T00:00:00.000Z`.

- [ ] **Step 2: Implement, run `npx vitest run tests/billing/ai-cost-rates.test.ts`, expect PASS, commit**

```bash
git add lib/billing/ai-cost-rates.ts lib/billing/ai-cost-query.ts tests/billing/ai-cost-rates.test.ts
git commit -m "feat: add integer AI cost rates and the monthly cost query"
```

### Task 6: Make `recordAiCall` succeed and carry cost

**Files:**

- Modify: `lib/billing/quota.ts`
- Modify: `app/actions/game-engine-actions.ts`
- Modify: `lib/ai/story-memory-updater.ts`
- Modify: `app/api/generate-scene/route.ts`
- Modify: `app/api/generate-portrait/route.ts`
- Test: `tests/billing/record-ai-call.test.ts`
- Test (static): extend `tests/billing/record-ai-call.test.ts` to read `app/api/tts/route.ts`

**Interfaces produced:**

```ts
export interface RecordAiCallInput {
  userId: string
  kind: QuotaKind | "turn_followup" | "portrait" | "memory" | "other"
  callType?: AiCallType
  provider?: AiProvider
  sessionId?: string | null
  playerId?: string | null
  modelName?: string
  contentMode?: string
  actionHash?: string
  promptTokens?: number
  completionTokens?: number
  estimatedCostMicrocents?: number
  status?: AiCallStatus
}

/** Null when the insert could not be stored. Never throws. */
export async function recordAiCall(entry: RecordAiCallInput): Promise<string | null>

export async function updateAiCallCost(
  id: string,
  patch: {
    modelName?: string
    provider?: AiProvider
    promptTokens?: number | null
    completionTokens?: number | null
    estimatedCostMicrocents?: number
    status?: AiCallStatus
  },
): Promise<void>
```

`callType` defaults: `turn` and `turn_followup` → `dm_turn`; `image` → `scene_art`; `portrait` → `portrait`; `tts` → `tts`; `memory` → `memory_update`; anything else → `other`.

When `estimatedCostMicrocents` is omitted, compute it with `estimateAiCallCostMicrocents`. Image and portrait callers pass `units: 1` by passing a precomputed cost from the route, or `recordAiCall` treats `kind` `image` or `portrait` as `units: 1`.

- [ ] **Step 1: Write the mock test first**

Mock `@/lib/db/index` so `db.insert().values()` captures the values and `returning()` resolves `[{ id: "audit-1" }]`. Assert:

- A call with no `actionHash` inserts `action_hash: "metered"` (non-null string).
- `kind: "image"` inserts `kind: "image"` and `call_type: "scene_art"`.
- `kind: "memory"` inserts `kind: "memory"` and `call_type: "memory_update"`.
- When `values()` rejects once with `{ code: "42703" }` and the implementation retries, the second values object does not include `provider`, `call_type`, `estimated_cost_microcents`, or `status`, and the function resolves `null` or the id without throwing. Prefer: first insert throws `42703`, second insert (legacy columns only) returns an id, function resolves that id.
- When `values()` rejects with `{ code: "23503" }`, the retry sets `user_id: null` and still does not throw.
- When `values()` rejects with a generic error, the function resolves `null` and `logger.error` was called with `"ai_call_metering_failed"`.
- `updateAiCallCost` swallows errors (mock `db.update` to throw; the promise resolves).

Also:

```ts
const tts = fs.readFileSync("app/api/tts/route.ts", "utf8")
expect(tts).not.toContain("recordAiCall")
expect(tts).toContain("410")
```

- [ ] **Step 2: Implement `recordAiCall` and `updateAiCallCost`**

Insert columns on the first try: existing columns plus `provider`, `call_type`, `estimated_cost_microcents`, `status`. `action_hash` is `entry.actionHash ?? "metered"`. `provider` defaults to `"unknown"`. `status` defaults to `"ok"`.

On `42703`, retry with only the pre-021 columns: `session_id`, `player_id`, `user_id`, `action_hash`, `content_mode`, `model_name`, `kind`, `prompt_tokens`, `completion_tokens`. Still a non-null `action_hash`.

On `23503`, retry once with `user_id: null` (full column set, then legacy set if that also returns `42703`). Log `ai_call_metering_user_missing`.

Any other error: log `ai_call_metering_failed` with `kind` and `String(err)`, return null.

`updateAiCallCost` try/catch, log `ai_call_cost_update_failed`, never throw. The update sets `model_name`, `provider`, `prompt_tokens`, `completion_tokens`, `estimated_cost_microcents`, `status`. If it fails with `42703`, retry with only `model_name`, `prompt_tokens`, `completion_tokens`.

Do not change `countUsedUnits`. It must keep counting only `image`, `tts`, and `turn`.

- [ ] **Step 3: Wire the DM path**

`DMCallResult` gains `provider: "xai" | "openrouter"`. The return at the `usage?.inputTokens` site includes `provider: route.provider`.

Replace the uncaught `db.insert(aiAuditLog)` in `processPlayerAction` (~line 766) with `recordAiCall`. Keep `kind: isDiceResult ? "turn_followup" : "turn"`, the sha256 `actionHash`, `contentMode`, and `modelName: getTextModelId()`. Provider can stay unknown until the call returns. Hold the returned id.

After `callDungeonMasterAI` resolves, `updateAiCallCost` with `modelName`, `provider`, token counts, `status: "ok"`, and `estimatedCostMicrocents` from `estimateAiCallCostMicrocents({ model, callType: "dm_turn", inputTokens, outputTokens })`. If the DM call throws, `updateAiCallCost` with `status: "error"` and cost 0 before rethrowing `DM_UNAVAILABLE` / `AI_NOT_CONFIGURED`. A metering failure must not replace those errors and must not skip the player-visible system message.

The opening `recordAiCall` (~line 1575) must capture the id. On success, `updateAiCallCost` from `dmResult`. On the fallback catch, `updateAiCallCost` with `status: "error"`. Do not log a row when the opening returns early because quota is exhausted (the current code returns before `recordAiCall` in that branch; keep that order).

- [ ] **Step 4: Wire story memory**

`updateStoryMemoryFromTurn` returns:

```ts
export interface MemoryModelAttempt {
  provider: "xai" | "openrouter"
  modelName: string
  inputTokens: number
  outputTokens: number
  status: "ok" | "error"
}
export interface StoryMemoryUpdateResult {
  memory: StoryMemory
  attempts: MemoryModelAttempt[]
}
```

Capture `usage` from each `generateText` result (`inputTokens` / `outputTokens`, same fields the DM path uses). A thrown attempt pushes `{ status: "error", inputTokens: 0, outputTokens: 0 }` for that route, then the existing failover continues. The successful attempt is `status: "ok"`. Early returns that skip the model (parse failure after a successful call) still include the successful attempt so the tokens are billed. `persistStoryMemoryAfterTurn` uses `result.memory` everywhere it used the old return value, including the cliché merge. Then, for each attempt, `await recordAiCall({ userId: session.owner_user_id, kind: "memory", callType: "memory_update", provider, modelName, sessionId: session_id, promptTokens, completionTokens, status, contentMode })`. `kind` must not be `"turn"`. This function is already inside try/catch; `recordAiCall` also never throws.

- [ ] **Step 5: Wire images**

`generate-scene` keeps `kind: "image"`. Pass `provider: "openrouter"`, `status: "ok"` when `imageUrl` is present, and `estimatedCostMicrocents` for one image unit plus any prompt-token cost you actually observed on the `generateText` that writes the image prompt. If that call's usage is missing, add only the 3,000,000 image unit. Do not insert a second audit row for the prompt (a second `kind: "image"` row would consume two image credits in `lib/billing/media-quota.ts`).

When the image provider returns no URL, `recordAiCall` once with `status: "error"`, `kind: "image"`, and cost 0, then keep the current 503 and credit refund. One failed row must not look like a successful image. `mediaAllowance` counts every `kind: "image"` row, including errors. That would punish a failure. So failed image attempts use `kind: "memory"` is wrong. Use `kind: "image"` only for successes. For failures use `kind: "other"` is not in the `recordAiCall` kind union. Add nothing to the quota kind union that `countUsedUnits` treats as a turn. Use `kind: "turn_followup"`? No. Extend the kind union with `"other"` only if `countUsedUnits` and `mediaAllowance` ignore it. `countUsedUnits` already uses `else 0`. `mediaAllowance` filters `kind === "image" | "portrait"`. So failure rows use `kind: "other"` (add `"other"` to the `RecordAiCallInput['kind']` union) and `callType: "scene_art"` or `"portrait"`, `status: "error"`, cost 0. Success rows keep `kind: "image"` or `"portrait"`.

`generate-portrait` success: `kind: "portrait"`, `provider: "openrouter"`, `callType: "portrait"`, cost = one image unit, `status: "ok"`. Failure: `kind: "other"`, `callType: "portrait"`, `status: "error"`, cost 0, and the existing error response stays.

- [ ] **Step 6: Run tests**

Run: `npx vitest run tests/billing/record-ai-call.test.ts tests/billing/ai-cost-rates.test.ts tests/billing/quota.test.ts tests/integration/solo-story-turn.test.ts`

Expected: PASS. `solo-story-turn.test.ts` mocks `recordAiCall` with `mockResolvedValue(undefined)`. Code that checks `if (auditId)` must treat `undefined` as missing. Do not require the mock to return an id.

- [ ] **Step 7: Commit**

```bash
git add lib/billing/quota.ts app/actions/game-engine-actions.ts lib/ai/story-memory-updater.ts app/api/generate-scene/route.ts app/api/generate-portrait/route.ts tests/billing/record-ai-call.test.ts
git commit -m "fix: record AI cost without failing gameplay when metering breaks"
```

### Batch 2 acceptance

- `recordAiCall` never throws. Missing `action_hash` is stored as `"metered"`. A `42703` retries the legacy insert. A `23503` retries with `user_id` null.
- Successful DM turns, openings, memory updates, scene images, and portraits store `estimated_cost_microcents` from `estimateAiCallCostMicrocents`. `kind` for quota is unchanged on success.
- `app/api/tts/route.ts` still returns 410 and does not call `recordAiCall`. TTS cost estimates are 0.
- `getUserMonthlyAiCostCents(userId, "YYYY-MM")` sums `estimated_cost_microcents` for that UTC month and returns integer cents.
- `fictionLimitViolation` still runs before quota on player actions.
- No `ai_call_metering_failed` path is removed; it remains the log line for unexpected insert errors.

---

# Batch 3 — Stripe revenue ledger and launch hardening

### Task 7: Pure fee, ledger drafts, and net profit

**Files:**

- Create: `lib/billing/net-profit.ts`, `lib/billing/revenue-ledger-math.ts`
- Test: `tests/billing/net-profit.test.ts`, `tests/billing/revenue-ledger-math.test.ts`

**Interfaces produced:**

```ts
export interface MonthlyNetProfitInput {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  /** Net dispute principal to subtract this month. Negative when a won dispute is credited back. */
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
}

export function computeUserMonthlyNetProfitCents(input: MonthlyNetProfitInput): number

/** 2.9% + 30¢, half-up, integer cents. */
export function estimateStripeFeeCents(grossCents: number): number
```

```ts
export type RevenueEventType =
  | "charge"
  | "refund"
  | "dispute_opened"
  | "dispute_won"
  | "dispute_lost"

export interface RevenueLedgerDraft {
  stripeEventId: string
  stripeObjectId: string
  eventType: RevenueEventType
  grossCents: number
  taxCents: number
  stripeFeeCents: number
  netCents: number
  currency: string
  stripeInvoiceId: string | null
  stripePaymentIntentId: string | null
  feeEstimated: boolean
  occurredAt: Date
  /** Hints for the DB layer. Not stored as their own columns. */
  stripeCustomerId: string | null
  userIdHint: string | null
}

export function estimateStripeFeeCents(grossCents: number): number

export function draftsFromStripeEvent(input: {
  eventId: string
  eventType: string
  object: Record<string, unknown> | undefined
  /** Sum of prior refund gross_cents already stored for this charge. Default 0. */
  priorRefundedCents?: number
  /** Fee in cents from balance_transaction.fee, when the caller already fetched it. */
  balanceTransactionFeeCents?: number | null
}): RevenueLedgerDraft[]
```

Put `estimateStripeFeeCents` in `net-profit.ts` and re-export it from `revenue-ledger-math.ts`, or the reverse. One definition. Tests import it from `net-profit.ts`.

`computeUserMonthlyNetProfitCents` returns `grossExTaxCents - stripeFeeCents - refundCents - disputeCents - disputeFeeCents - aiCostCents`. Every field except `disputeCents` must be a non-negative integer; otherwise throw `Error("net profit inputs must be non-negative integers")`. `disputeCents` must be an integer and may be negative. The result may be negative.

`estimateStripeFeeCents(4500)` is `161`. `estimateStripeFeeCents(0)` is `30` (the fixed fee still applies to a formula check; charge drafts with `grossCents <= 0` do not call it).

`draftsFromStripeEvent` returns `[]` for types it does not handle, including `invoice.payment_failed`, `customer.subscription.updated`, and `radar.early_fraud_warning.created`.

**Charges**

- `invoice.paid`: `eventType: "charge"`. `stripeObjectId` is the invoice id. `grossCents` is `amount_paid` (integer cents). `taxCents` is the sum of `total_tax_amounts[].amount`, or `tax` when that array is missing, else 0. Clamp tax into `0..grossCents`. `currency` is the lowercased invoice currency or `"usd"`. `stripeInvoiceId` is the invoice id. `stripePaymentIntentId` from `payment_intent` (string or `{id}`). `stripeCustomerId` from `customer` (string or `{id}`). `occurredAt` from `status_transitions.paid_at` (unix seconds) or `created`, else `new Date()`.
- `checkout.session.completed` and `checkout.session.async_payment_succeeded`: return a charge draft only when `mode === "payment"` and `payment_status === "paid"`. `grossCents` is `amount_total`. Tax is `total_details.amount_tax` or 0. `stripeObjectId` is the session id. `userIdHint` is `metadata.userId` or `client_reference_id`. Do not emit a draft for subscription-mode checkouts (those pay via `invoice.paid`).

Fee: if `balanceTransactionFeeCents` is a non-negative integer, `stripeFeeCents` is that value and `feeEstimated` is false. Otherwise `stripeFeeCents` is `estimateStripeFeeCents(grossCents)` and `feeEstimated` is true.

`netCents` for a charge is `grossCents - taxCents - stripeFeeCents`.

**Refunds**

`charge.refunded`: `amount_refunded` on the charge is cumulative. `delta = amount_refunded - (priorRefundedCents ?? 0)`. If `delta <= 0`, return `[]`. Otherwise one `refund` draft: `grossCents = delta`, `taxCents = 0`, `stripeFeeCents = 0`, `feeEstimated = true`, `netCents = -delta`, `stripeObjectId` is the charge id, `stripePaymentIntentId` from `payment_intent`. A second event with a higher cumulative amount produces only the new delta. The same `stripe_event_id` is the DB idempotency key; this function does not know about redelivery.

**Disputes**

`charge.dispute.created`: `eventType: "dispute_opened"`. `grossCents` is `amount`. `stripeObjectId` is the dispute id. `stripePaymentIntentId` from `payment_intent`. `stripeFeeCents` is `balanceTransactionFeeCents` when provided, else `0` with `feeEstimated: true`. Do not apply the 2.9% + 30¢ formula to disputes. `netCents = -(grossCents + stripeFeeCents)`.

`charge.dispute.closed`: read `status`. `won` → `dispute_won`, `grossCents = amount`, `stripeFeeCents = 0`, `feeEstimated = false`, `netCents = amount`. `lost` → `dispute_lost`, `grossCents = 0`, `netCents = 0`, fee from `balanceTransactionFeeCents` or 0/`feeEstimated: true` (the open row usually already holds the fee; a closed fee is stored only when the caller passes one). Any other status, including `charge_refunded`, returns `[]` so the refund event remains the money row.

- [ ] **Step 1: Write the tests with the numbers above, including a cumulative refund of 1000 then 2500 producing deltas 1000 and 1500, a subscription checkout producing no draft, and net profit:**

```ts
expect(computeUserMonthlyNetProfitCents({
  grossExTaxCents: 4500,
  stripeFeeCents: 161,
  refundCents: 0,
  disputeCents: 0,
  disputeFeeCents: 0,
  aiCostCents: 420,
})).toBe(3919)

expect(computeUserMonthlyNetProfitCents({
  grossExTaxCents: 0,
  stripeFeeCents: 0,
  refundCents: 0,
  disputeCents: -4500,
  disputeFeeCents: 0,
  aiCostCents: 0,
})).toBe(4500)
```

- [ ] **Step 2: Implement, run the two test files, expect PASS, commit**

```bash
git add lib/billing/net-profit.ts lib/billing/revenue-ledger-math.ts tests/billing/net-profit.test.ts tests/billing/revenue-ledger-math.test.ts
git commit -m "feat: add pure Stripe fee and net-profit helpers"
```

### Task 8: Webhook upsert and monthly revenue summary

**Files:**

- Create: `lib/billing/stripe-client.ts`, `lib/billing/revenue-ledger.ts`
- Modify: `lib/auth-server.ts`, `lib/billing/processor.ts`, `scripts/create-stripe-webhook.mjs`, `tests/billing/processor-events.test.ts`
- Test: add cases to `tests/billing/revenue-ledger-math.test.ts` only if new pure helpers appear. The DB writer is mocked from the processor test.

**Interfaces produced:**

```ts
export function getStripeClient(): Stripe | null

export interface UserMonthlyRevenueSummary {
  yearMonth: string
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  currency: "usd"
}

export async function getUserMonthlyRevenueSummary(
  userId: string,
  yearMonth: string,
): Promise<UserMonthlyRevenueSummary>

export async function recordRevenueLedgerEntries(
  event: { id: string; type: string },
  object: Record<string, unknown> | undefined,
): Promise<void>
```

`getStripeClient` returns `null` when `STRIPE_SECRET_KEY` is unset (build and unit tests). It does not check the webhook secret. `lib/auth-server.ts` keeps the existing throw when a client exists and `STRIPE_WEBHOOK_SECRET` is missing. Replace the local `new Stripe` with `getStripeClient()`.

`recordRevenueLedgerEntries`:

1. If the event type is not one of `invoice.paid`, `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`, return.
2. For a refund, sum existing `gross_cents` where `stripe_object_id` is the charge id and `event_type = 'refund'`. Pass that as `priorRefundedCents`.
3. Resolve a fee only for charges and `dispute_opened`. Use `getStripeClient()`. Charge path: invoice `charge` id, or checkout `payment_intent` latest charge. `stripe.charges.retrieve(id, { expand: ["balance_transaction"] })`, read `balance_transaction.fee` when it is a number. Any throw or missing client → `balanceTransactionFeeCents: null` (the draft flags `fee_estimated`). Do not let a fee lookup throw out of this function.
4. Build drafts. Resolve `user_id`: `userIdHint` if non-empty; else `subscription.referenceId` where `stripeSubscriptionId` equals the invoice's `subscription`; else `"user"."stripeCustomerId"` or `subscription.stripeCustomerId` matching `stripeCustomerId`. Unresolved user is null. Log `stripe_revenue_user_unresolved` and still insert.
5. Insert each draft. `id` is `crypto.randomUUID()`. `onConflictDoNothing()` on `stripe_event_id` (the unique column). A conflict is success.
6. Skip drafts whose `currency !== "usd"` after lowercasing, and log `stripe_revenue_non_usd`.
7. This function may throw on a missing table (`42P01`) or a failed insert that is not a unique conflict. `handleBillingEvent` already deletes the `billing_events` claim and rethrows, so Stripe retries. Do not swallow `42P01`. Game routes do not call this function.

`getUserMonthlyRevenueSummary` uses `utcMonthRange`. Sum only `currency = 'usd'` and `user_id = userId` inside the range.

- `grossExTaxCents` = sum of `gross_cents - tax_cents` where `event_type = 'charge'`
- `stripeFeeCents` = sum of `stripe_fee_cents` where `event_type = 'charge'`
- `refundCents` = sum of `gross_cents` where `event_type = 'refund'`
- `disputeCents` = sum of `gross_cents` for `dispute_opened` minus sum of `gross_cents` for `dispute_won`
- `disputeFeeCents` = sum of `stripe_fee_cents` where `event_type` is `dispute_opened` or `dispute_lost`

Return zeros when the user has no rows. Throw on a bad `yearMonth` via `utcMonthRange`.

`dispatchBillingEvent` calls `await recordRevenueLedgerEntries(event, details.object)` after the existing switch, for every event, including ones the switch ignores. The writer no-ops unknown types. Do not record revenue inside `claimBillingEvent`.

`scripts/create-stripe-webhook.mjs` `WEBHOOK_EVENTS` gains `"charge.dispute.closed"`. Do not call the Stripe API against production from this task. `docs/RUNBOOKS.md` gets a short note under the webhook section: the live Dashboard endpoint must also subscribe to `charge.dispute.closed`, and `GET /api/health` is the uptime probe.

`tests/billing/processor-events.test.ts`: add

```ts
vi.mock("@/lib/billing/revenue-ledger", () => ({
  recordRevenueLedgerEntries: vi.fn().mockResolvedValue(undefined),
}))
```

Import the mock and assert the invoice.paid test calls it once with the event id. Existing assertions must still pass. If the mock is omitted, the real writer runs against the test's partial `db` mock and the suite fails.

- [ ] **Step 1: Implement the writer and the summary query.**
- [ ] **Step 2: Run**

Run: `npx vitest run tests/billing/processor-events.test.ts tests/billing/net-profit.test.ts tests/billing/revenue-ledger-math.test.ts tests/billing/plans.test.ts`

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add lib/billing/stripe-client.ts lib/billing/revenue-ledger.ts lib/auth-server.ts lib/billing/processor.ts scripts/create-stripe-webhook.mjs tests/billing/processor-events.test.ts docs/RUNBOOKS.md
git commit -m "feat: record Stripe charges, refunds, and disputes on the revenue ledger"
```

### Task 9: Health route and security headers

**Files:**

- Create: `lib/build-info.ts`, `lib/security/launch-headers.mjs`, `app/api/health/route.ts`
- Modify: `app/api/version/route.ts`, `next.config.mjs`
- Test: `tests/security/launch-headers.test.ts`

**Interfaces produced:**

```ts
export function getBuildId(): string
```

Same fallback order the version route uses today: `VERCEL_GIT_COMMIT_SHA` sliced to 12, else `VERCEL_DEPLOYMENT_ID`, else `BUILD_ID`, else `"dev"`. `app/api/version/route.ts` calls `getBuildId()` and keeps `Cache-Control: no-store, max-age=0`.

`lib/security/launch-headers.mjs`:

```js
export const LAUNCH_SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
]

export const FORBIDDEN_LAUNCH_HEADERS = [
  "Content-Security-Policy",
  "Content-Security-Policy-Report-Only",
  "Cross-Origin-Embedder-Policy",
  "Cross-Origin-Resource-Policy",
]
```

`next.config.mjs` imports `LAUNCH_SECURITY_HEADERS` and sets `async headers() { return [{ source: "/:path*", headers: LAUNCH_SECURITY_HEADERS }] }`. `microphone=()` does not affect `speechSynthesis`. `X-Frame-Options: SAMEORIGIN` does not block the Stripe iframe Eldoria embeds; it stops other sites from framing Eldoria. Do not set COEP, CORP, or a CSP. Blob art (`**.public.blob.vercel-storage.com`), `data:` images, and `js.stripe.com` must keep loading.

`GET /api/health`:

```ts
export const dynamic = "force-dynamic"
```

Body on success: `{ ok: true, db: "up", buildId }`. Run `db.execute(sql`select 1`)`. On failure: status 503, `{ ok: false, db: "down", buildId }`. Do not include `err.message` (it can contain a host name). Header `Cache-Control: no-store`. Import `db` inside the handler's try, or catch a missing `DATABASE_URL` as down, so `next build` does not require a live database at import time. Match the lazy pattern already used by routes that touch `lib/db/index.ts`. If that module throws at import when `DATABASE_URL` is missing, dynamic-import it inside the try.

- [ ] **Step 1: Header test**

```ts
import { describe, expect, it } from "vitest"
import { FORBIDDEN_LAUNCH_HEADERS, LAUNCH_SECURITY_HEADERS } from "../../lib/security/launch-headers.mjs"

describe("launch security headers", () => {
  it("sets nosniff, a strict referrer, and SAMEORIGIN", () => {
    const keys = LAUNCH_SECURITY_HEADERS.map((h) => h.key)
    expect(keys).toContain("X-Content-Type-Options")
    expect(keys).toContain("Referrer-Policy")
    expect(keys).toContain("X-Frame-Options")
    expect(LAUNCH_SECURITY_HEADERS.find((h) => h.key === "X-Frame-Options")?.value).toBe("SAMEORIGIN")
  })

  it("does not set a CSP, COEP, or CORP", () => {
    for (const key of FORBIDDEN_LAUNCH_HEADERS) {
      expect(LAUNCH_SECURITY_HEADERS.map((h) => h.key)).not.toContain(key)
    }
  })
})
```

- [ ] **Step 2: Implement health and headers. Run the header test and `npx tsc --noEmit --pretty false`. Fix errors in files this task touched.**

- [ ] **Step 3: Commit**

```bash
git add lib/build-info.ts lib/security/launch-headers.mjs app/api/health/route.ts app/api/version/route.ts next.config.mjs tests/security/launch-headers.test.ts
git commit -m "feat: add a no-store health check and safe launch headers"
```

### Batch 3 acceptance

- `billing_revenue_ledger` inserts are idempotent on `stripe_event_id`.
- `invoice.paid` and paid one-time checkouts become `charge` rows. Subscription checkouts do not double-count.
- `charge.refunded` stores the delta of `amount_refunded`, not the cumulative total.
- `charge.dispute.created` / `closed` map to `dispute_opened`, `dispute_won`, and `dispute_lost` as specified. `charge.dispute.closed` is listed in `scripts/create-stripe-webhook.mjs`.
- Missing `balance_transaction.fee` sets `fee_estimated` true and uses `estimateStripeFeeCents` for charges only.
- `computeUserMonthlyNetProfitCents` and `getUserMonthlyRevenueSummary` are the Wave 3 plug-in. Pair them with `getUserMonthlyAiCostCents`.
- `GET /api/health` returns `no-store` JSON and 503 when the database ping fails, without leaking the error text.
- Response headers do not include CSP, COEP, or CORP.
- Existing `handleBillingEvent` tests still pass, including duplicate-event behavior.

---

## Wave 3 plug-in (do not build it here)

```ts
import { getUserMonthlyAiCostCents } from "@/lib/billing/ai-cost-query"
import { getUserMonthlyRevenueSummary } from "@/lib/billing/revenue-ledger"
import { computeUserMonthlyNetProfitCents } from "@/lib/billing/net-profit"

const revenue = await getUserMonthlyRevenueSummary(userId, yearMonth)
const aiCostCents = await getUserMonthlyAiCostCents(userId, yearMonth)
const netProfitCents = computeUserMonthlyNetProfitCents({
  grossExTaxCents: revenue.grossExTaxCents,
  stripeFeeCents: revenue.stripeFeeCents,
  refundCents: revenue.refundCents,
  disputeCents: revenue.disputeCents,
  disputeFeeCents: revenue.disputeFeeCents,
  aiCostCents,
})
```

`yearMonth` is `YYYY-MM` UTC. AI cost before migration 021 is 0. Rows with `fee_estimated: true` are still included; Wave 3 may display that flag later. This wave does not add the flag to the summary object.

## Verification the implementer runs before pushing

```bash
npx vitest run \
  tests/lib/copy-lint.test.ts \
  tests/legal \
  tests/account/export-data.test.ts \
  tests/billing/ai-cost-rates.test.ts \
  tests/billing/record-ai-call.test.ts \
  tests/billing/net-profit.test.ts \
  tests/billing/revenue-ledger-math.test.ts \
  tests/billing/processor-events.test.ts \
  tests/billing/plans.test.ts \
  tests/billing/quota.test.ts \
  tests/security/launch-headers.test.ts \
  tests/security/postgres-error.test.ts \
  tests/scripts/migrations.test.ts \
  tests/integration/solo-story-turn.test.ts
npx tsc --noEmit --pretty false
```

Then `npm run lint` and `npm run coverage`. Coverage includes `lib/**/*.ts` and `app/actions/**/*.ts` (`vitest.config.ts` thresholds: statements 29, branches 20, functions 28, lines 29). Keep new database modules thin so untested SQL does not pull the gate under those numbers. Do not lower the thresholds. Do not run `npm run migrate` against production. The CI `migrations` job applies the file to a throwaway Postgres 16 and applies it a second time.

Manual iPhone check (375×667 and 430×932) after `npm run dev`:

- `/pricing` shows the turns/art/voice sentence and no Mature Mode wording. Footer links work. Cookie bar does not cover the plan buttons.
- `/terms` says 18 and links to the new policies.
- `/game/<id>` shows no footer and no cookie bar over the story.
- Account Danger Zone: Download my data and Delete account are both tappable. A signed-out fetch of `/api/account/export` is 401.

## Self-review

| Requirement | Task |
|---|---|
| Remove Mature Mode from pricing | Task 1 |
| User-facing 21+ → 18+, art anchors kept | Task 1 |
| Copy regression test | Task 1 |
| Terms, privacy, refunds, content policy, four new legal routes | Task 2 |
| Real subprocessors | Task 2 and Locked decision 14 |
| Effective date and counsel comment, no banner | Task 2 |
| Footer off the story viewport | Task 2 |
| Cookie banner, preferences, analytics opt-in, GPC | Task 3 |
| Terms acceptance columns and non-blocking fallback | Task 0, Task 3 |
| `GET /api/account/export` and the account button | Task 4 |
| `ai_call_metering_failed` diagnosis and fix | Locked decision 5, Task 6 |
| Audit cost columns and `estimateAiCallCostMicrocents` | Task 0, Task 5, Task 6 |
| `getUserMonthlyAiCostCents` | Task 5 |
| `billing_revenue_ledger` and webhook upsert | Task 0, Task 7, Task 8 |
| `computeUserMonthlyNetProfitCents` and `getUserMonthlyRevenueSummary` | Task 7, Task 8 |
| `GET /api/health` and header verification | Task 9 |
| Phase 4 report queue, Phase 7 load test, emailed export zip | Explicitly out of scope |
