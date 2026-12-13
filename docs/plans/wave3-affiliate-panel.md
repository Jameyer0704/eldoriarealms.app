# Wave 3 — Affiliate Panel (25% Net-Profit Share) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a server-attributed affiliate program that pays 25% of each referred player's monthly net profit, with a 45-day hold, a $50 manual payout floor, and an iPhone-first portal for standard affiliates and marketing directors.

**Architecture:** One idempotent migration, `scripts/022_affiliate_profit_share.sql`, adds the affiliate tables. Pure functions in `lib/affiliates/commission-engine.ts` turn Wave 2 per-user month snapshots into statement lines. `getUserMonthlyRevenueSummary` and `getUserMonthlyAiCostCents` stay the only readers of `billing_revenue_ledger` and `ai_audit_log`. Route handlers and server pages call thin services. No code path creates a Stripe transfer.

**Tech Stack:** Next.js App Router route handlers, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `isAdmin()` role gate, existing `checkRateLimit` / `clientIp`, HMAC cookies via `BETTER_AUTH_SECRET`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PRs do that.

## Global Constraints

- Commission for one referred user for one calendar month is `floor(commission_rate_bps / 10000 × max(0, net_profit_cents + carry_forward_cents))`. Default `commission_rate_bps` is `2500` (25%). `net_profit_cents` is the integer returned by `computeUserMonthlyNetProfitCents` in `lib/billing/net-profit.ts`: `gross_ex_tax_cents - stripe_fee_cents - refund_cents - dispute_cents - dispute_fee_cents - ai_cost_cents`.
- Inputs to that helper come from `getUserMonthlyRevenueSummary(userId, yearMonth)` and `getUserMonthlyAiCostCents(userId, yearMonth)`. Do not re-sum `billing_revenue_ledger` or `ai_audit_log` anywhere else. Do not re-estimate a Stripe fee when the ledger already stored `stripe_fee_cents`.
- `disputeCents` from the summary may be negative (a won dispute). Pass it through. Do not clamp it to zero. `computeUserMonthlyNetProfitCents` already allows a negative `disputeCents` and rejects a negative value for every other field.
- Carry-forward is per referred user, in profit cents, and only the negative remainder (`min(0, net + carry_in)`). A negative user does not reduce another user's commission or another affiliate's balance.
- A referred user who has never had a `billing_revenue_ledger` row with `event_type = 'charge'` is free-tier for that month. Their AI cost applied to net profit is `min(aiCostCents, 300)`. Paying months use the full AI cost.
- Payouts never move money. No `stripe.transfers`, no Connect transfer, no PayPal/Wise API call. `stripe_connect_account_id` is a nullable column for a later hook and stays unused.
- Every payout needs two admin steps: `approve`, then `mark_paid` with a reference note. Reject releases the reserved statement lines.
- Self-referral (same user id, normalized email, or IP/device hash overlap with the affiliate) writes no `active` referral. Cookie is HttpOnly, SameSite=Lax, 60 days, first valid click wins.
- Holdback is 45 days after the last UTC day of `year_month`. Minimum payout is 5000 cents. W-9/tax flag must not be `missing`.
- Standard tier term is 12 months from `attributed_at`. Director `term_months` null means lifetime. Term is copied onto the referral at attribution and is not rewritten when the affiliate's term later changes.
- `/affiliates`, `/affiliate-terms`, and `/r/[code]` never contain the words "mature" or "21+".
- iPhone Safari is the layout target (375×667 and 430×932). Tap targets `min-h-11 min-w-11`. Inputs `text-base`. Page roots respect `env(safe-area-inset-*)`. Do not set `maximumScale` or `userScalable: false`.
- Migration `022` is additive and safe to apply twice. `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS` then `ADD CONSTRAINT`, `INSERT INTO schema_migrations ... ON CONFLICT (id) DO NOTHING`. No dollar-quoted strings (`$$`). The statement splitter in `scripts/apply-migrations.mjs` and CI (`.github/workflows/ci.yml` applies every `scripts/NNN_*.sql` twice) both depend on that.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or Playwright in this wave. `server-only` is aliased to `tests/stubs/empty.ts`.
- Coverage include is `lib/**/*.ts`. Keep database services thin so the tested pure module carries the branches. Do not lower the thresholds in `vitest.config.ts`.

## Locked decisions

1. **Cash-basis months.** A charge, refund, or dispute counts in the UTC month of `billing_revenue_ledger.occurred_at`, which is what `getUserMonthlyRevenueSummary` already returns. This wave does not accrue annual plans as 1/12. An annual invoice paid in March commissions in March, net of March AI cost. A later refund lands in the refund month and carries forward on that user.
2. **Per-user floor, then sum.** `commission_cents` on a statement is the sum of per-user floored shares. It is not `floor(25% × summed net)`. Negative users do not offset positive users. The portal copy says so.
3. **Free-tier cap is $3 of AI per free month, and it cannot touch other players.** `FREE_TIER_AI_DEFICIT_CAP_CENTS = 300`. Isolation is the withdrawable-balance clamp in `computeWithdrawableBalanceCents`: each user's economic commission is `max(0, …)` before users are summed. A viral free cohort can only park a negative carry on themselves.
4. **Withdrawable balance subtracts payouts and pending holdback, and it clamps each user at zero.** `sum(userWithdrawable) - reservedOrPaidPayouts`. Pending statement commissions are held. Unabsorbed negative carry reduces that same user's economic total. It does not reduce a teammate. Paying the balance does not edit carry; the next month's formula still sees it, and already-paid amounts are subtracted, so the lifetime total stays `25%` of lifetime profit.
5. **`clawed_back` is for a paid month whose ledger got worse.** Recompute does not rewrite `paid` line amounts. If a fresh in-memory compute of that paid month is lower, set the statement to `clawed_back`, keep the paid commission figure, and set `clawback_profit_cents` on that user's earliest open line to the net shortfall (assignment, not increment). Open-month refunds that already sit in that month's summary are not also clawed back.
6. **No `?to=` redirect.** `/r/[code]` always 302s to `/` on the same host. Campaign is `?c=` only. This avoids an open redirect.
7. **Guests are not referred users.** `getUserId()` inserts `@anonymous.eldoria` rows outside Better Auth. The attribution hook runs only from Better Auth `databaseHooks.user.create.after`, which does not see those inserts. Emails ending in `@anonymous.eldoria` are ignored if they ever appear.
8. **Admin gate is `isAdmin()`.** `lib/admin.ts` checks `user.role === "admin"`. There is no email allowlist. Match `app/admin/page.tsx`: no session redirects to `/login`; signed-in non-admin redirects to `/`. API routes return 401 and 403. The cron caller may instead send `Authorization: Bearer ${CRON_SECRET}`. If `CRON_SECRET` is unset, that path is 401. Do not copy the cleanup cron's fail-open behavior.
9. **Director rollup is visibility, not a second commission.** `parent_affiliate_id` points at a director. The director sees child clicks, signups, and the child's commission. That child commission is not added to the director's payable balance. No override percentage.
10. **Manual payout rails.** `payout_method` is `ach`, `paypal`, `wise`, or `stripe_connect`. `payout_handle` is an email or account hint, never a full account number. `mark_paid` stores the human's confirmation in `reference_note`.
11. **Dispute fees are stored.** The requested statement column list has no `dispute_fee_cents`. The Wave 2 formula needs it or the portal cannot tie to the cent. Both `affiliate_monthly_statements` and `affiliate_statement_lines` have `dispute_fee_cents`. The portal groups it under "Stripe fees, refunds, and disputes".
12. **Three extra tables, same migration.** `affiliate_statement_lines` (per-user carry), `affiliate_known_devices` (hashed IP/UA for self-referral), `affiliate_audit_log` (admin approve, ban, fraud clear, payout). All additive. `referred_user_id` stays unique, so a player has one affiliate forever.

## Wave 2 contracts this wave calls

Do not change these signatures.

```ts
// lib/billing/revenue-ledger.ts
export interface UserMonthlyRevenueSummary {
  yearMonth: string
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  currency: "usd"
}
export function getUserMonthlyRevenueSummary(userId: string, yearMonth: string): Promise<UserMonthlyRevenueSummary>

// lib/billing/ai-cost-query.ts
export function utcMonthRange(yearMonth: string): { start: Date; end: Date }
export function getUserMonthlyAiCostCents(userId: string, yearMonth: string): Promise<number>

// lib/billing/net-profit.ts
export function computeUserMonthlyNetProfitCents(input: {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
}): number
```

`getUserMonthlyAiCostCents` sums `ai_audit_log.estimated_cost_microcents` for every status and call type in the UTC month, then `microcentsToCents` (`Math.round(microcents / 1_000_000)`). Failed calls are included. That is the AI cost the affiliate formula uses.

`estimateStripeFeeCents(4500)` is `161`. The worked example uses a ledger fee of `161`, not a fresh estimate, but the test asserts the helper still returns `161` so the example cannot drift from Wave 2.

Worked example, Hero month, no carry: gross ex tax `$45.00` (4500), Stripe fee 161, AI `$4.20` (420). Net `3919`. Share `floor(3919 × 2500 / 10000) = 979` cents (`$9.79`).

## File map

### Create

| File | Responsibility |
|---|---|
| `scripts/022_affiliate_profit_share.sql` | Tables, checks, indexes, migration row |
| `lib/affiliates/constants.ts` | Rates, windows, caps, cookie name, slug regexes |
| `lib/affiliates/commission-engine.ts` | Pure month statement, fraud decision, withdrawable balance, holdback date |
| `lib/affiliates/cookie.ts` | Sign, verify, and "first click wins" for `eld_ref` |
| `lib/affiliates/code.ts` | Slug check and campaign sanitize |
| `lib/affiliates/email.ts` | Email normalize for self-referral |
| `lib/affiliates/hash.ts` | HMAC of IP and user agent |
| `lib/affiliates/attribution.ts` | Bind cookie to a new user. `server-only` |
| `lib/affiliates/statements.ts` | Idempotent recompute. `server-only` |
| `lib/affiliates/payouts.ts` | Request and admin decision. `server-only`. No Stripe |
| `lib/affiliates/queries.ts` | Portal and admin DTOs. No referred-user email on the affiliate DTO |
| `lib/affiliates/format.ts` | `formatUsdFromCents` |
| `app/r/[code]/route.ts` | Click log, cookie, redirect `/` |
| `app/api/affiliates/apply/route.ts` | Apply |
| `app/api/affiliates/payouts/request/route.ts` | Payout request |
| `app/api/admin/affiliates/recompute/route.ts` | Admin or cron recompute |
| `app/api/admin/affiliates/[id]/route.ts` | Approve, pause, ban, director, fraud clear |
| `app/api/admin/affiliates/payouts/[id]/route.ts` | Approve, mark paid, reject |
| `app/affiliates/page.tsx` | Portal and apply view |
| `app/affiliate-terms/page.tsx` | Program terms |
| `app/admin/affiliates/page.tsx` | Admin console |
| `components/affiliates/portal.tsx` | Client portal (copy link, payout button) |
| `components/affiliates/statement-cards.tsx` | Mobile cards + desktop table |
| `components/affiliates/admin-console.tsx` | Admin actions |
| `tests/affiliates/commission-engine.test.ts` | Formula, cap, holdback, clawback, self-referral, balance |
| `tests/affiliates/cookie.test.ts` | HMAC and first-click |
| `tests/affiliates/migration-022.test.ts` | Idempotent SQL hygiene |
| `tests/affiliates/copy.test.ts` | No "mature", no "21+" |
| `tests/affiliates/dto.test.ts` | Affiliate DTO has no email |

### Modify

| File | Change |
|---|---|
| `lib/db/schema.ts` | Drizzle tables mirroring migration 022. Same PR as the SQL |
| `lib/auth-server.ts` | `databaseHooks.user.create.after` calls `attributeNewUser` |
| `components/legal/site-footer.tsx` | Link `{ href: "/affiliate-terms", label: "Affiliates" }` |
| `app/cookies/page.tsx` | List `eld_ref` as an essential affiliate cookie (HttpOnly, 60 days). Do not say "mature" |
| `app/admin/page.tsx` | Link to `/admin/affiliates` |
| `app/account/page.tsx` | Link "Affiliate program" to `/affiliates` |
| `vercel.json` | Daily cron `30 6 * * *` → `/api/admin/affiliates/recompute` |
| `tests/lib/copy-lint.test.ts` | Add the new public affiliate pages to the 21+ ban list |

### Do not modify

`lib/billing/net-profit.ts`, `lib/billing/revenue-ledger.ts`, `lib/billing/ai-cost-query.ts`, `lib/billing/processor.ts`, `scripts/021_launch_legal_metering_ledger.sql`, pricing pages, `lib/billing/catalog.json`, gameplay routes.

---

## Shared module (Batch 1 creates it; Batch 2 is the only caller of the month math)

### Task 1: Constants, cookie, hash, email, code

**Files:**
- Create: `lib/affiliates/constants.ts`
- Create: `lib/affiliates/cookie.ts`
- Create: `lib/affiliates/hash.ts`
- Create: `lib/affiliates/email.ts`
- Create: `lib/affiliates/code.ts`
- Test: `tests/affiliates/cookie.test.ts`

**Interfaces:**
- Consumes: `BETTER_AUTH_SECRET` at runtime. Tests pass the pepper in.
- Produces: the names below. Later tasks import these and do not redeclare the numbers.

```ts
export const AFFILIATE_COOKIE_NAME = "eld_ref"
export const ATTRIBUTION_WINDOW_DAYS = 60
export const ATTRIBUTION_WINDOW_SECONDS = 60 * 60 * 24 * 60
export const DEFAULT_COMMISSION_RATE_BPS = 2500
export const DEFAULT_TERM_MONTHS = 12
export const HOLDBACK_DAYS = 45
export const MIN_PAYOUT_CENTS = 5000
export const FREE_TIER_AI_DEFICIT_CAP_CENTS = 300
export const VELOCITY_SIGNUPS_PER_HOUR = 8
export const CLICK_RATE_LIMIT_PER_MINUTE = 30

export const CODE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/
export const CAMPAIGN_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/
```

`eld_ref` value is `v1.${base64url(json)}.${base64url(hmacSha256(pepper, "v1." + json))}` with json `{ code, campaign: string | null, clickId, iat, exp }` where `exp = iat + ATTRIBUTION_WINDOW_SECONDS`. `iat` and `exp` are unix seconds.

- [ ] **Step 1: Write the failing cookie tests**

```ts
import { describe, expect, it } from "vitest"
import { decideCookieWrite, signAttributionCookie, verifyAttributionCookie } from "@/lib/affiliates/cookie"

const pepper = "test-pepper"
const now = 1_700_000_000

describe("eld_ref cookie", () => {
  it("round-trips a first click", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: "tiktok-bio", clickId: "c1", iat: now, exp: now + 60 * 60 * 24 * 60 },
      pepper,
    )
    expect(verifyAttributionCookie(token, pepper, now + 10)).toEqual({
      code: "ada",
      campaign: "tiktok-bio",
      clickId: "c1",
      iat: now,
      exp: now + 60 * 60 * 24 * 60,
    })
  })

  it("rejects a tampered code", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 100 },
      pepper,
    )
    const [, payload, sig] = token.split(".")
    const forged = `v1.${Buffer.from(JSON.stringify({ code: "eve", campaign: null, clickId: "c1", iat: now, exp: now + 100 })).toString("base64url")}.${sig}`
    expect(verifyAttributionCookie(forged, pepper, now)).toBeNull()
    expect(payload.length).toBeGreaterThan(0)
  })

  it("rejects an expired cookie", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 10 },
      pepper,
    )
    expect(verifyAttributionCookie(token, pepper, now + 11)).toBeNull()
  })

  it("keeps the first valid cookie", () => {
    const existing = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 1000 },
      pepper,
    )
    expect(
      decideCookieWrite({ existingToken: existing, pepper, now: now + 5, incomingCode: "grace" }),
    ).toEqual({ set: false })
  })

  it("replaces a missing or expired cookie", () => {
    expect(decideCookieWrite({ existingToken: null, pepper, now, incomingCode: "grace" }).set).toBe(true)
    const stale = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 10 },
      pepper,
    )
    expect(decideCookieWrite({ existingToken: stale, pepper, now: now + 11, incomingCode: "grace" }).set).toBe(true)
  })
})
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/affiliates/cookie.test.ts`

Expected: FAIL, cannot find `@/lib/affiliates/cookie`.

- [ ] **Step 3: Implement the modules**

`signAttributionCookie` / `verifyAttributionCookie` / `decideCookieWrite` behave as the tests. Verification uses `timingSafeEqual` on the raw HMAC bytes. Any parse, version, or signature failure returns `null`. `decideCookieWrite` returns `{ set: false }` when `verifyAttributionCookie(existing, pepper, now)` is non-null. Otherwise `{ set: true }`.

`hashAffiliateSignal(kind: "ip" | "ua" | "device", value: string, pepper: string): string` is HMAC-SHA256 hex of `${kind}:${value}`. Device value is `${ip}\n${ua}`. Empty pepper throws.

`normalizeEmail`: trim, lowercase, strip `+tag` from the local part. `gmail.com` and `googlemail.com` also drop dots and become `gmail.com`.

`isAffiliateCode` uses `CODE_RE`. `sanitizeCampaign(raw: string | null): string | null` lowercases and returns null unless `CAMPAIGN_RE` matches. Prefer `c` over `utm_campaign` when both are present; the route passes one string in.

- [ ] **Step 4: Re-run the cookie test**

Run: `npm test -- tests/affiliates/cookie.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/affiliates/constants.ts lib/affiliates/cookie.ts lib/affiliates/hash.ts lib/affiliates/email.ts lib/affiliates/code.ts tests/affiliates/cookie.test.ts
git commit -m "feat: add affiliate cookie and slug helpers"
```

---

## Batch 1 — Data model, referral links, server-side attribution (Phases 9–10)

### Task 2: Migration 022 and Drizzle schema

**Files:**
- Create: `scripts/022_affiliate_profit_share.sql`
- Modify: `lib/db/schema.ts`
- Test: `tests/affiliates/migration-022.test.ts`

**Interfaces:**
- Consumes: existing `"user"` table and `schema_migrations`.
- Produces: the tables below. Drizzle export names: `affiliates`, `affiliateClicks`, `affiliateReferrals`, `affiliateMonthlyStatements`, `affiliateStatementLines`, `affiliatePayouts`, `affiliateKnownDevices`, `affiliateAuditLog`. Column camelCase matches `billingRevenueLedger` (`userId` → `user_id`).

- [ ] **Step 1: Write the SQL hygiene test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

const sql = fs.readFileSync("scripts/022_affiliate_profit_share.sql", "utf8")

describe("022 affiliate migration", () => {
  it("has no dollar quotes", () => {
    expect(sql.includes("$$")).toBe(false)
  })

  it("creates every table idempotently", () => {
    for (const table of [
      "affiliates",
      "affiliate_clicks",
      "affiliate_referrals",
      "affiliate_monthly_statements",
      "affiliate_statement_lines",
      "affiliate_payouts",
      "affiliate_known_devices",
      "affiliate_audit_log",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`)
    }
  })

  it("creates indexes with IF NOT EXISTS and records itself", () => {
    expect(sql).toContain("CREATE INDEX IF NOT EXISTS")
    expect(sql).toContain("CREATE UNIQUE INDEX IF NOT EXISTS affiliate_referrals_user_idx")
    expect(sql).toContain("ON CONFLICT (id) DO NOTHING")
    expect(sql).toContain("'022_affiliate_profit_share'")
  })

  it("drops checks before adding them", () => {
    expect(sql).toContain("DROP CONSTRAINT IF EXISTS affiliates_tier_check")
    expect(sql).toContain("ADD CONSTRAINT affiliates_tier_check")
  })
})
```

- [ ] **Step 2: Run it and confirm FAIL** because the file does not exist.

Run: `npm test -- tests/affiliates/migration-022.test.ts`

- [ ] **Step 3: Write the migration**

```sql
-- 022_affiliate_profit_share.sql
-- Affiliate program: links, attribution, monthly profit-share, manual payouts.
-- Idempotent: CI applies this file twice (see .github/workflows/ci.yml).
-- No dollar quotes.

CREATE TABLE IF NOT EXISTS affiliates (
  id text PRIMARY KEY,
  user_id text NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE RESTRICT,
  code text NOT NULL UNIQUE,
  tier text NOT NULL DEFAULT 'standard',
  status text NOT NULL DEFAULT 'pending',
  commission_rate_bps integer NOT NULL DEFAULT 2500,
  term_months integer,
  parent_affiliate_id text REFERENCES affiliates(id) ON DELETE SET NULL,
  payout_method text,
  payout_handle text,
  w9_status text NOT NULL DEFAULT 'missing',
  stripe_connect_account_id text,
  terms_accepted_at timestamp,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_tier_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_tier_check
  CHECK (tier IN ('standard', 'director'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_status_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_status_check
  CHECK (status IN ('pending', 'active', 'paused', 'banned'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_rate_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_rate_check
  CHECK (commission_rate_bps >= 0 AND commission_rate_bps <= 10000);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_term_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_term_check
  CHECK (term_months IS NULL OR term_months > 0);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_payout_method_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_payout_method_check
  CHECK (payout_method IS NULL OR payout_method IN ('ach', 'paypal', 'wise', 'stripe_connect'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_w9_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_w9_check
  CHECK (w9_status IN ('missing', 'received', 'not_required'));

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  code text NOT NULL,
  campaign text,
  landing_path text NOT NULL DEFAULT '/',
  ip_hash text NOT NULL,
  ua_hash text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_clicks_affiliate_created_idx
  ON affiliate_clicks (affiliate_id, created_at);
CREATE INDEX IF NOT EXISTS affiliate_clicks_ip_hash_idx
  ON affiliate_clicks (ip_hash);

CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  referred_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  code text NOT NULL,
  campaign text,
  click_id text,
  first_click_at timestamp NOT NULL,
  attributed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  attribution_expires_at timestamp,
  status text NOT NULL DEFAULT 'active',
  fraud_reason text,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS affiliate_referrals_user_idx
  ON affiliate_referrals (referred_user_id);
CREATE INDEX IF NOT EXISTS affiliate_referrals_affiliate_idx
  ON affiliate_referrals (affiliate_id, status);

ALTER TABLE affiliate_referrals DROP CONSTRAINT IF EXISTS affiliate_referrals_status_check;
ALTER TABLE affiliate_referrals ADD CONSTRAINT affiliate_referrals_status_check
  CHECK (status IN ('active', 'flagged_fraud', 'revoked'));

CREATE TABLE IF NOT EXISTS affiliate_monthly_statements (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  year_month text NOT NULL,
  active_referred_users integer NOT NULL DEFAULT 0,
  gross_ex_tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  refund_cents integer NOT NULL DEFAULT 0,
  dispute_cents integer NOT NULL DEFAULT 0,
  dispute_fee_cents integer NOT NULL DEFAULT 0,
  ai_cost_cents integer NOT NULL DEFAULT 0,
  net_profit_cents integer NOT NULL DEFAULT 0,
  carry_forward_in_cents integer NOT NULL DEFAULT 0,
  carry_forward_out_cents integer NOT NULL DEFAULT 0,
  commission_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  eligible_for_payout_at timestamp NOT NULL,
  computed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (affiliate_id, year_month)
);

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_status_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_status_check
  CHECK (status IN ('pending', 'payable', 'paid', 'clawed_back'));

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_month_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_month_check
  CHECK (year_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_commission_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_commission_check
  CHECK (commission_cents >= 0);

CREATE TABLE IF NOT EXISTS affiliate_statement_lines (
  id text PRIMARY KEY,
  statement_id text NOT NULL REFERENCES affiliate_monthly_statements(id) ON DELETE CASCADE,
  referred_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  gross_ex_tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  refund_cents integer NOT NULL DEFAULT 0,
  dispute_cents integer NOT NULL DEFAULT 0,
  dispute_fee_cents integer NOT NULL DEFAULT 0,
  ai_cost_cents integer NOT NULL DEFAULT 0,
  ai_cost_applied_cents integer NOT NULL DEFAULT 0,
  free_tier_cap_applied boolean NOT NULL DEFAULT false,
  net_profit_cents integer NOT NULL DEFAULT 0,
  carry_forward_in_cents integer NOT NULL DEFAULT 0,
  carry_forward_out_cents integer NOT NULL DEFAULT 0,
  clawback_profit_cents integer NOT NULL DEFAULT 0,
  commission_cents integer NOT NULL DEFAULT 0,
  inclusion text NOT NULL DEFAULT 'full',
  payout_id text,
  UNIQUE (statement_id, referred_user_id)
);

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_inclusion_check;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_inclusion_check
  CHECK (inclusion IN ('full', 'clawback_only', 'excluded'));

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_commission_check;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_commission_check
  CHECK (commission_cents >= 0);

CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  amount_cents integer NOT NULL,
  method text NOT NULL,
  payout_handle text NOT NULL,
  reference_note text,
  status text NOT NULL DEFAULT 'pending_approval',
  requested_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  approved_at timestamp,
  paid_at timestamp
);

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_status_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_status_check
  CHECK (status IN ('pending_approval', 'approved', 'paid', 'rejected'));

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_amount_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_amount_check
  CHECK (amount_cents >= 5000);

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_method_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_method_check
  CHECK (method IN ('ach', 'paypal', 'wise', 'stripe_connect'));

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_payout_fkey;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_payout_fkey
  FOREIGN KEY (payout_id) REFERENCES affiliate_payouts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS affiliate_payouts_affiliate_status_idx
  ON affiliate_payouts (affiliate_id, status);

CREATE TABLE IF NOT EXISTS affiliate_known_devices (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  ua_hash text NOT NULL,
  device_hash text NOT NULL,
  last_seen_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (affiliate_id, ip_hash, ua_hash)
);

CREATE TABLE IF NOT EXISTS affiliate_audit_log (
  id text PRIMARY KEY,
  affiliate_id text REFERENCES affiliates(id) ON DELETE SET NULL,
  actor_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  action text NOT NULL,
  detail text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_audit_log_affiliate_idx
  ON affiliate_audit_log (affiliate_id, created_at);

INSERT INTO schema_migrations (id)
VALUES ('022_affiliate_profit_share')
ON CONFLICT (id) DO NOTHING;
```

`code` is stored already-lowercased. Uniqueness is the column constraint `code text NOT NULL UNIQUE` only. Do not add a second unique index on `code`.

Mirror every column in `lib/db/schema.ts` with `$defaultFn(() => crypto.randomUUID())` on text primary keys. `parentAffiliateId` references `affiliates.id` through `AnyPgColumn` (already imported in `schema.ts`). `termMonths` is nullable. Standard applicants write `12`. Directors may write `null`.

`updated_at` is application-written. No trigger.

- [ ] **Step 4: Re-run the hygiene test**

Run: `npm test -- tests/affiliates/migration-022.test.ts`

Expected: PASS. CI will apply the file twice against Postgres. Locally, do not point this at production.

- [ ] **Step 5: Commit**

```bash
git add scripts/022_affiliate_profit_share.sql lib/db/schema.ts tests/affiliates/migration-022.test.ts
git commit -m "feat: add affiliate profit-share tables"
```

### Task 3: `/r/[code]` click route

**Files:**
- Create: `app/r/[code]/route.ts`
- Modify: none beyond the helpers from Task 1

**Interfaces:**
- Consumes: `decideCookieWrite`, `signAttributionCookie`, `sanitizeCampaign`, `isAffiliateCode`, `hashAffiliateSignal`, `checkRateLimit`, `clientIp`.
- Produces: a 302 to `/` and, when the code is active and the visitor is under the rate limit, an `affiliate_clicks` row plus an optional `Set-Cookie`.

Behavior, in order:

1. Read `code` from the path. If `isAffiliateCode` fails, 302 to `/` with no cookie and no insert.
2. Load the affiliate by `code`. Status must be `active`. Otherwise the same empty 302. Pending, paused, and banned codes do not set a cookie. Always 302, so the response code does not reveal whether the code exists.
3. Hash IP (`clientIp`) and `user-agent` (missing UA hashes as `""`). Rate-limit key `affiliate-click:${ipHash}`, limit `CLICK_RATE_LIMIT_PER_MINUTE`, window 60 seconds. When `allowed` is false, 302 with no insert and no cookie change.
4. Insert `affiliate_clicks` (`landing_path` is always `/`, `campaign` from `sanitizeCampaign` of `c` or else `utm_campaign`).
5. Read cookie `eld_ref`. `decideCookieWrite`. When `set` is false, do not emit `Set-Cookie`. When `set` is true, `Set-Cookie` with `httpOnly: true`, `sameSite: "lax"`, `secure` in production only, `path: "/"`, `maxAge: ATTRIBUTION_WINDOW_SECONDS`. No `Domain` attribute. Payload `iat` is now, `exp` is now plus the window, `clickId` is the inserted click id, `campaign` is the sanitized campaign.
6. `NextResponse.redirect(new URL("/", req.url), 302)`.

Do not log the raw IP or the raw user agent. The click insert is the log.

Record a known device when the request has a session whose user id equals `affiliates.user_id` (the affiliate opened their own link). That is how self-click IP overlap is stored even before the dashboard loads.

- [ ] **Step 1: Implement the route as specified.** There is no unit test harness for route handlers in this repo. Cover the decision helper in Task 1, and cover fraud in Task 4's pure tests. A manual check is: unknown code redirects to `/` without `eld_ref`.
- [ ] **Step 2: Commit**

```bash
git add app/r/[code]/route.ts
git commit -m "feat: record affiliate clicks and set a first-click cookie"
```

### Task 4: Signup attribution hook

**Files:**
- Create: `lib/affiliates/attribution.ts`
- Modify: `lib/auth-server.ts`
- Uses: `evaluateReferralFraud` from Task 5. Implement Task 5's pure function before wiring this hook, or land both commits on the same branch before opening the implementation PR.

**Interfaces:**
- Consumes: cookie verify, `normalizeEmail`, `hashAffiliateSignal`, `evaluateReferralFraud`, `attributionExpiresAt`.
- Produces: `attributeNewUser({ userId, email, ip, userAgent, now }): Promise<{ attributed: boolean }>`.

`lib/auth-server.ts` gains a `databaseHooks` block beside `emailAndPassword`. Import `headers` from `next/headers`. IP parsing matches `clientIp` in `lib/security/rate-limit.ts` (first `x-forwarded-for` hop, else `x-real-ip`, else `"unknown"`).

```ts
databaseHooks: {
  user: {
    create: {
      after: async (created) => {
        if (created.email.endsWith("@anonymous.eldoria")) return
        const headerList = await headers()
        const forwarded = headerList.get("x-forwarded-for")
        const ip = forwarded?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown"
        await attributeNewUser({
          userId: created.id,
          email: created.email,
          ip,
          userAgent: headerList.get("user-agent") ?? "",
          now: new Date(),
        })
      },
    },
  },
},
```

`attributeNewUser`:

1. Read `eld_ref` via `cookies()`. If missing or `verifyAttributionCookie` returns null, return `{ attributed: false }` without writing.
2. Load the active affiliate for `payload.code`. If none, clear the cookie and return.
3. Load the affiliate's user email and the set of `ip_hash` / `device_hash` from `affiliate_known_devices` plus HMAC of each `session.ipAddress` / `session.userAgent` for `affiliates.user_id` (skip null IPs). Do not persist those session hashes.
4. Count existing referrals for this affiliate with `attributed_at` in the last hour, then pass `recentSignupsOnCode` as that count plus one so the signup being created is included. The 8th signup in the hour is flagged. `evaluateReferralFraud`. Insert `affiliate_referrals` with `onConflictDoNothing` on `referred_user_id`.
   - `ok`: `status = 'active'`, `attribution_expires_at = attributionExpiresAt(now, affiliate.term_months)`, `first_click_at` from the click row (`payload.clickId`) or from `payload.iat`.
   - `flagged_fraud`: insert that status and `fraud_reason`. The player still gets an account.
   - `revoked`: insert `revoked` and `fraud_reason`. Do not leave a second chance on the cookie.
5. Clear `eld_ref` (`maxAge: 0`, same path and flags) after any insert attempt, including conflict.
6. A second call is a no-op because of the unique user index.

Standard affiliates are created with `term_months = 12`, so expiry is attribution time plus 12 calendar months (UTC month arithmetic). Director `term_months` null stores `attribution_expires_at` null.

- [ ] **Step 1: Wire the hook and the service.**
- [ ] **Step 2: Commit**

```bash
git add lib/affiliates/attribution.ts lib/auth-server.ts
git commit -m "feat: bind the affiliate cookie when an account is created"
```

### Batch 1 acceptance

- Applying `scripts/022_affiliate_profit_share.sql` twice in CI does not error and does not add a second `schema_migrations` row.
- `GET /r/some-active-code?c=tiktok-bio` inserts one click, sets `eld_ref` HttpOnly SameSite=Lax, and redirects to `/`.
- A second click with a different code within 60 days inserts a click for the second code and does not replace `eld_ref`.
- Unknown, pending, paused, and banned codes redirect to `/` with no cookie.
- A Better Auth signup with a valid cookie creates one `affiliate_referrals` row and clears the cookie. Repeating the hook does not create a second row.
- Guest `@anonymous.eldoria` inserts do not create referrals.
- Same user id, normalized email (`a.b+c@gmail.com` vs `abc@googlemail.com`), or IP/device hash overlap inserts `revoked` / `self_*`, never `active`.
- `/r/[code]` response HTML is empty (redirect). It does not contain "mature".

---

## Batch 2 — Commission engine, holdback, fraud, payouts (Phases 11, 13, 14)

### Task 5: Pure commission engine and fraud

**Files:**
- Create: `lib/affiliates/commission-engine.ts`
- Test: `tests/affiliates/commission-engine.test.ts`

**Interfaces:**
- Consumes: `computeUserMonthlyNetProfitCents`, `utcMonthRange`, constants.
- Produces: the exports below. `statements.ts` and `payouts.ts` call these and do not reimplement the math.

```ts
export type ReferralStatus = "active" | "flagged_fraud" | "revoked"
export type StatementStatus = "pending" | "payable" | "paid" | "clawed_back"
export type LineInclusion = "full" | "clawback_only" | "excluded"

export interface FraudInput {
  affiliateUserId: string
  referredUserId: string
  affiliateEmail: string
  referredEmail: string
  signupIpHash: string
  signupDeviceHash: string
  affiliateIpHashes: string[]
  affiliateDeviceHashes: string[]
  recentSignupsOnCode: number
}

export type FraudDecision =
  | { ok: true }
  | { ok: false; status: "revoked"; reason: "self_user_id" | "self_email" | "self_ip" | "self_device" }
  | { ok: false; status: "flagged_fraud"; reason: "velocity" }

export interface ReferredUserMonthInput {
  referredUserId: string
  status: ReferralStatus
  attributedAt: Date
  attributionExpiresAt: Date | null
  hasEverPaid: boolean
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  carryForwardInCents: number
  clawbackProfitCents: number
}

export interface StatementLineDraft {
  referredUserId: string
  inclusion: LineInclusion
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  aiCostAppliedCents: number
  freeTierCapApplied: boolean
  netProfitCents: number
  carryForwardInCents: number
  carryForwardOutCents: number
  clawbackProfitCents: number
  commissionCents: number
}

export interface MonthStatementDraft {
  yearMonth: string
  commissionRateBps: number
  activeReferredUsers: number
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  carryForwardInCents: number
  carryForwardOutCents: number
  commissionCents: number
  eligibleForPayoutAt: Date
  lines: StatementLineDraft[]
}

export interface BalanceLine {
  referredUserId: string
  yearMonth: string
  statementStatus: StatementStatus
  commissionCents: number
  carryForwardOutCents: number
  payoutId: string | null
}

export function evaluateReferralFraud(input: FraudInput): FraudDecision
export function holdbackEligibleAt(yearMonth: string): Date
export function attributionExpiresAt(attributedAt: Date, termMonths: number | null): Date | null
export function promoteStatementStatus(status: StatementStatus, eligibleForPayoutAt: Date, now: Date): StatementStatus
export function computeAffiliateMonthStatement(input: {
  yearMonth: string
  commissionRateBps: number
  users: ReferredUserMonthInput[]
}): MonthStatementDraft
export function computeWithdrawableBalanceCents(input: {
  lines: BalanceLine[]
  commissionRateBps: number
  reservedOrPaidCents: number
}): number
export function clawbackProfitCents(storedNet: number, freshNet: number): number
```

Rules inside `computeAffiliateMonthStatement`:

- Month window is `utcMonthRange(yearMonth)`. A user is in range when `attributedAt < end`.
- `inTerm` when `attributionExpiresAt` is null or `start < attributionExpiresAt`.
- `flagged_fraud` or `revoked`: `inclusion = "excluded"`, all money fields 0, `commissionCents` 0. Flagged carry out equals carry in (freeze). Revoked carry out is 0.
- Out of range, or out of term with no refund and no dispute and no dispute fee: omit the line.
- Out of term but `refundCents !== 0` or `disputeCents !== 0` or `disputeFeeCents !== 0`: `inclusion = "clawback_only"`, zero gross, stripe fee, and AI, keep the refund and dispute fields.
- Otherwise `inclusion = "full"`.
- Free-tier: `hasEverPaid === false`. `aiCostAppliedCents = min(aiCostCents, 300)`, `freeTierCapApplied` true when the raw cost was higher. Paying users: applied equals raw.
- `carryForwardInCents` on the line is `user.carryForwardInCents + user.clawbackProfitCents`.
- `netProfitCents = computeUserMonthlyNetProfitCents` with the applied AI cost.
- `base = netProfitCents + carryForwardInCents`. `commissionCents = floor(max(0, base) * commissionRateBps / 10000)`. `carryForwardOutCents = min(0, base)`.
- Statement totals sum the lines. `ai_cost_cents` sums **applied** cost. `activeReferredUsers` counts lines whose inclusion is not `excluded`. `eligibleForPayoutAt = holdbackEligibleAt(yearMonth)`.
- `holdbackEligibleAt("2026-01")` is `2026-03-17T00:00:00.000Z` (31 Jan + 45 days).
- `promoteStatementStatus`: `paid` and `clawed_back` stay. `pending` becomes `payable` when `now >= eligibleForPayoutAt`. `payable` stays `payable`.
- `evaluateReferralFraud` order: same user id → `self_user_id`; `normalizeEmail` match → `self_email`; signup IP hash in the affiliate set → `self_ip`; signup device hash in the affiliate set → `self_device`; `recentSignupsOnCode >= 8` → `velocity` flagged; else ok. Revoke checks win over velocity.
- `computeWithdrawableBalanceCents`: group lines by `referredUserId`. User economic = sum of **every** line's `commissionCents` (including lines that already have a `payoutId`) plus the latest line's carry commission. Latest is max `yearMonth`. Carry commission is `floor(carryForwardOutCents * rate / 10000)` when that carry is negative, else 0. User pending = sum of `commissionCents` on lines whose `statementStatus` is `pending`. User withdrawable = `max(0, economic - pending)`. Do not also drop lines that have a `payoutId`; the payout dollars are removed once, via `reservedOrPaidCents`. Affiliate result = sum of user withdrawables − `reservedOrPaidCents`. It may be negative; the payout service treats anything under `5000` as not payable.
- `clawbackProfitCents(storedNet, freshNet)` returns `min(0, freshNet - storedNet)`.

- [ ] **Step 1: Write the failing tests** in `tests/affiliates/commission-engine.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import {
  attributionExpiresAt,
  clawbackProfitCents,
  computeAffiliateMonthStatement,
  computeWithdrawableBalanceCents,
  evaluateReferralFraud,
  holdbackEligibleAt,
  promoteStatementStatus,
} from "@/lib/affiliates/commission-engine"

const hero = {
  referredUserId: "user-hero",
  status: "active" as const,
  attributedAt: new Date("2026-01-02T00:00:00.000Z"),
  attributionExpiresAt: new Date("2027-01-02T00:00:00.000Z"),
  hasEverPaid: true,
  grossExTaxCents: 4500,
  stripeFeeCents: 161,
  refundCents: 0,
  disputeCents: 0,
  disputeFeeCents: 0,
  aiCostCents: 420,
  carryForwardInCents: 0,
  clawbackProfitCents: 0,
}

describe("25% net profit", () => {
  it("matches the Hero month worked example", () => {
    expect(estimateStripeFeeCents(4500)).toBe(161)
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [hero],
    })
    expect(draft.lines[0].netProfitCents).toBe(3919)
    expect(draft.commissionCents).toBe(979)
    expect(draft.lines[0].carryForwardOutCents).toBe(0)
  })

  it("floors per user and does not let a loss reduce another player's share", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [
        hero,
        { ...hero, referredUserId: "user-loss", grossExTaxCents: 0, stripeFeeCents: 0, aiCostCents: 0, refundCents: 4500, hasEverPaid: true },
      ],
    })
    expect(draft.lines.find((l) => l.referredUserId === "user-hero")?.commissionCents).toBe(979)
    expect(draft.lines.find((l) => l.referredUserId === "user-loss")?.commissionCents).toBe(0)
    expect(draft.commissionCents).toBe(979)
  })

  it("adds a won dispute back because dispute cents are negative", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [{ ...hero, grossExTaxCents: 0, stripeFeeCents: 0, aiCostCents: 0, disputeCents: -4500 }],
    })
    expect(draft.lines[0].netProfitCents).toBe(4500)
    expect(draft.commissionCents).toBe(1125)
  })

  it("pays nothing on a 1-cent base", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [{ ...hero, grossExTaxCents: 1, stripeFeeCents: 0, aiCostCents: 0 }],
    })
    expect(draft.commissionCents).toBe(0)
  })
})

describe("free-tier $3 cap", () => {
  it("caps a never-paid player's AI deficit at 300 cents", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [{
        ...hero,
        referredUserId: "user-free",
        hasEverPaid: false,
        grossExTaxCents: 0,
        stripeFeeCents: 0,
        aiCostCents: 2000,
      }],
    })
    const line = draft.lines[0]
    expect(line.freeTierCapApplied).toBe(true)
    expect(line.aiCostAppliedCents).toBe(300)
    expect(line.netProfitCents).toBe(-300)
    expect(line.commissionCents).toBe(0)
    expect(line.carryForwardOutCents).toBe(-300)
  })

  it("uses full AI cost once the player has ever paid", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [{ ...hero, hasEverPaid: true, aiCostCents: 2000, carryForwardInCents: -300 }],
    })
    expect(draft.lines[0].freeTierCapApplied).toBe(false)
    expect(draft.lines[0].aiCostAppliedCents).toBe(2000)
    expect(draft.lines[0].netProfitCents).toBe(2339)
    expect(draft.lines[0].commissionCents).toBe(509)
  })

  it("does not let free-player carry reduce a paying player's withdrawable balance", () => {
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 0,
      lines: [
        { referredUserId: "free", yearMonth: "2026-01", statementStatus: "payable", commissionCents: 0, carryForwardOutCents: -30000, payoutId: null },
        { referredUserId: "hero", yearMonth: "2026-01", statementStatus: "payable", commissionCents: 979, carryForwardOutCents: 0, payoutId: null },
      ],
    })
    expect(balance).toBe(979)
  })
})

describe("holdback", () => {
  it("opens 45 days after the last UTC day of the month", () => {
    expect(holdbackEligibleAt("2026-01").toISOString()).toBe("2026-03-17T00:00:00.000Z")
    expect(holdbackEligibleAt("2026-02").toISOString()).toBe("2026-04-14T00:00:00.000Z")
  })

  it("promotes pending to payable only after that instant", () => {
    const at = holdbackEligibleAt("2026-01")
    expect(promoteStatementStatus("pending", at, new Date(at.getTime() - 1))).toBe("pending")
    expect(promoteStatementStatus("pending", at, at)).toBe("payable")
    expect(promoteStatementStatus("paid", at, at)).toBe("paid")
    expect(promoteStatementStatus("clawed_back", at, at)).toBe("clawed_back")
  })
})

describe("refund clawback and carry", () => {
  it("carries a later refund against that player only", () => {
    const jan = computeAffiliateMonthStatement({
      yearMonth: "2026-01",
      commissionRateBps: 2500,
      users: [hero],
    })
    const feb = computeAffiliateMonthStatement({
      yearMonth: "2026-02",
      commissionRateBps: 2500,
      users: [{
        ...hero,
        grossExTaxCents: 0,
        stripeFeeCents: 0,
        aiCostCents: 100,
        refundCents: 4500,
        carryForwardInCents: jan.lines[0].carryForwardOutCents,
      }],
    })
    expect(feb.lines[0].netProfitCents).toBe(-4600)
    expect(feb.lines[0].commissionCents).toBe(0)
    expect(feb.lines[0].carryForwardOutCents).toBe(-4600)
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 0,
      lines: [
        { referredUserId: "user-hero", yearMonth: "2026-01", statementStatus: "payable", commissionCents: jan.commissionCents, carryForwardOutCents: 0, payoutId: null },
        { referredUserId: "user-hero", yearMonth: "2026-02", statementStatus: "pending", commissionCents: 0, carryForwardOutCents: -4600, payoutId: null },
      ],
    })
    expect(balance).toBe(0)
  })

  it("subtracts payouts already reserved or paid", () => {
    const balance = computeWithdrawableBalanceCents({
      commissionRateBps: 2500,
      reservedOrPaidCents: 979,
      lines: [
        { referredUserId: "user-hero", yearMonth: "2026-01", statementStatus: "payable", commissionCents: 979, carryForwardOutCents: 0, payoutId: "pay-1" },
        { referredUserId: "user-hero", yearMonth: "2026-03", statementStatus: "payable", commissionCents: 979, carryForwardOutCents: 0, payoutId: null },
      ],
    })
    expect(balance).toBe(979)
  })

  it("records a paid-month shortfall as negative profit cents", () => {
    expect(clawbackProfitCents(3919, 3919)).toBe(0)
    expect(clawbackProfitCents(3919, -581)).toBe(-4500)
  })
})

describe("term window", () => {
  it("uses a clawback-only line after the term when a refund arrives", () => {
    const draft = computeAffiliateMonthStatement({
      yearMonth: "2027-02",
      commissionRateBps: 2500,
      users: [{
        ...hero,
        attributionExpiresAt: new Date("2027-01-02T00:00:00.000Z"),
        grossExTaxCents: 4500,
        refundCents: 4500,
        aiCostCents: 400,
      }],
    })
    expect(draft.lines[0].inclusion).toBe("clawback_only")
    expect(draft.lines[0].grossExTaxCents).toBe(0)
    expect(draft.lines[0].aiCostAppliedCents).toBe(0)
    expect(draft.lines[0].refundCents).toBe(4500)
  })

  it("keeps a null director term open", () => {
    expect(attributionExpiresAt(new Date("2026-01-15T12:00:00.000Z"), null)).toBeNull()
    expect(attributionExpiresAt(new Date("2026-01-15T12:00:00.000Z"), 12)?.toISOString()).toBe("2027-01-15T12:00:00.000Z")
  })
})

describe("self-referral", () => {
  const base = {
    affiliateUserId: "aff-user",
    referredUserId: "new-user",
    affiliateEmail: "Ada@Gmail.com",
    referredEmail: "player@example.com",
    signupIpHash: "ip-new",
    signupDeviceHash: "dev-new",
    affiliateIpHashes: ["ip-aff"],
    affiliateDeviceHashes: ["dev-aff"],
    recentSignupsOnCode: 0,
  }

  it("blocks the same user id", () => {
    expect(evaluateReferralFraud({ ...base, referredUserId: "aff-user" })).toEqual({
      ok: false, status: "revoked", reason: "self_user_id",
    })
  })

  it("blocks a normalized email match", () => {
    expect(evaluateReferralFraud({ ...base, referredEmail: "a.da+tag@googlemail.com" })).toEqual({
      ok: false, status: "revoked", reason: "self_email",
    })
  })

  it("blocks an IP hash overlap", () => {
    expect(evaluateReferralFraud({ ...base, signupIpHash: "ip-aff" })).toEqual({
      ok: false, status: "revoked", reason: "self_ip",
    })
  })

  it("blocks a device hash overlap", () => {
    expect(evaluateReferralFraud({ ...base, signupDeviceHash: "dev-aff" })).toEqual({
      ok: false, status: "revoked", reason: "self_device",
    })
  })

  it("flags the 8th signup in an hour without revoking", () => {
    expect(evaluateReferralFraud({ ...base, recentSignupsOnCode: 7 })).toEqual({ ok: true })
    expect(evaluateReferralFraud({ ...base, recentSignupsOnCode: 8 })).toEqual({
      ok: false, status: "flagged_fraud", reason: "velocity",
    })
  })

  it("lets a distinct player through", () => {
    expect(evaluateReferralFraud(base)).toEqual({ ok: true })
  })
})
```

The paying-month assertion is `509`: net `4500 - 161 - 2000 = 2339`, base `2339 - 300 = 2039`, `floor(2039 × 2500 / 10000) = 509`.

- [ ] **Step 2: Run and confirm FAIL**

Run: `npm test -- tests/affiliates/commission-engine.test.ts`

- [ ] **Step 3: Implement `lib/affiliates/commission-engine.ts` to satisfy the tests.** No `server-only` import. No database import.
- [ ] **Step 4: Re-run**

Run: `npm test -- tests/affiliates/commission-engine.test.ts tests/billing/net-profit.test.ts`

Expected: PASS. Wave 2 net-profit tests stay green.

- [ ] **Step 5: Commit**

```bash
git add lib/affiliates/commission-engine.ts tests/affiliates/commission-engine.test.ts
git commit -m "feat: add the 25% net-profit commission engine"
```

### Task 6: Idempotent recompute

**Files:**
- Create: `lib/affiliates/statements.ts`
- Create: `app/api/admin/affiliates/recompute/route.ts`
- Modify: `vercel.json`

**Interfaces:**
- Consumes: `computeAffiliateMonthStatement`, `promoteStatementStatus`, `clawbackProfitCents`, `getUserMonthlyRevenueSummary`, `getUserMonthlyAiCostCents`, `utcMonthRange`.
- Produces: `recomputeAffiliateMonths({ yearMonths, now }): Promise<{ affiliates: number; promoted: number; clawbacks: number }>`.

`POST /api/admin/affiliates/recompute`

- Auth: `isAdmin()` or `Authorization: Bearer ${CRON_SECRET}` when the env var is non-empty and matches. Otherwise 401. Non-admin session without the bearer is 403.
- Body JSON `{ "yearMonth"?: "YYYY-MM" }`. Missing or invalid `yearMonth`: recompute the previous UTC month and the current UTC month.
- `export const dynamic = "force-dynamic"`.
- Response 200 `{ ok: true, yearMonths: string[], affiliates: number, promoted: number, clawbacks: number }`.

`vercel.json` crons gain `{ "path": "/api/admin/affiliates/recompute", "schedule": "30 6 * * *" }`. Vercel Cron issues a GET. Export `GET` and `POST` as the same handler so the daily cron works. The handler reads `yearMonth` from the JSON body when `Content-Type` is JSON, otherwise defaults to previous + current month.

Service algorithm, per affiliate with `status` in `active` or `paused` (paused still computes so a later resume is accurate; `banned` and `pending` are skipped), per `yearMonth`:

1. Load referrals for the affiliate.
2. For each referral, `hasEverPaid` is true when a `charge` row exists for `referred_user_id` with `occurred_at < monthEnd`. Call the two Wave 2 readers. Previous line `carry_forward_out_cents` for that user (latest `year_month` strictly before this one) is `carryForwardInCents`. Existing open line's `clawback_profit_cents` is passed through so a recompute does not stack it.
3. If the stored statement is `paid` or `clawed_back`: do not update its money columns. Compute a fresh draft in memory. For each user, if `clawbackProfitCents(storedLine.net, freshLine.net) < 0`, assign that value to `clawback_profit_cents` on the user's earliest statement line that is still `pending` or `payable` and whose `payout_id` is null. Increment the response `clawbacks` when any assignment changes a value. Set the paid statement's status to `clawed_back` when any user shortfall is non-zero. Leave `commission_cents` as originally paid.
4. Otherwise upsert the statement on `(affiliate_id, year_month)`. Replace lines: delete lines for that statement whose `payout_id` is null, insert the draft lines, keep lines that already have a `payout_id` untouched. If a locked line exists, do not insert a duplicate `(statement_id, referred_user_id)`; leave the locked line and skip that user. New statements start `pending`. Then `promoteStatementStatus` using `now`.
5. Statements with a `payout_id` on every positive-commission line whose payout is `paid` become `paid`. Do this after promotion.
6. The whole affiliate-month write is one database transaction. A second call with the same input updates rows in place and returns the same totals.

Flagged and revoked users still get a draft line from the pure function (`excluded`). Persist those lines so the admin queue can see them. Their `commission_cents` stays 0.

- [ ] **Step 1: Implement the service and route.** Do not import Stripe.
- [ ] **Step 2: Run** `npm test -- tests/affiliates/commission-engine.test.ts` and `npm run typecheck`.
- [ ] **Step 3: Commit**

```bash
git add lib/affiliates/statements.ts app/api/admin/affiliates/recompute/route.ts vercel.json
git commit -m "feat: recompute affiliate statements without moving money"
```

### Task 7: Payout request and admin decision

**Files:**
- Create: `lib/affiliates/payouts.ts`
- Create: `app/api/affiliates/payouts/request/route.ts`
- Create: `app/api/admin/affiliates/payouts/[id]/route.ts`
- Create: `app/api/admin/affiliates/[id]/route.ts`

**Interfaces:**
- Consumes: `computeWithdrawableBalanceCents`, `MIN_PAYOUT_CENTS`, `isAdmin`.
- Produces: `requestAffiliatePayout(userId)`, `decideAffiliatePayout({ payoutId, adminUserId, action, referenceNote })`, `updateAffiliateAdmin(...)`.

`POST /api/affiliates/payouts/request` (session required):

| Condition | HTTP | Body |
|---|---|---|
| No session | 401 | `{ "error": "sign_in_required" }` |
| No affiliate row, or status not `active` | 403 | `{ "error": "affiliate_inactive" }` |
| `w9_status === "missing"` | 422 | `{ "error": "tax_form_required" }` |
| `payout_method` or `payout_handle` null | 422 | `{ "error": "payout_method_required" }` |
| An existing payout in `pending_approval` or `approved` | 409 | `{ "error": "payout_open" }` |
| `computeWithdrawableBalanceCents < 5000` | 422 | `{ "error": "below_minimum", "balanceCents": number, "minimumCents": 5000 }` |
| Success | 200 | `{ "ok": true, "payoutId": string, "amountCents": number, "status": "pending_approval" }` |

On success, insert `affiliate_payouts` with `amount_cents` equal to the withdrawable balance, method and handle copied from the affiliate, status `pending_approval`. Set `payout_id` on every unpaid line that belongs to a `payable` statement and contributed to a user whose withdrawable is positive. Do not attach `pending` lines. Do not call Stripe. Write `affiliate_audit_log` action `payout_requested`.

`POST /api/admin/affiliates/payouts/[id]` body:

```ts
{ action: "approve" | "mark_paid" | "reject"; referenceNote?: string }
```

Admin only (401 / 403 as above).

- `approve`: from `pending_approval` only. Sets `approved`, `approved_by_user_id`, `approved_at`. Does not set `paid_at`. No transfer.
- `mark_paid`: from `approved` only. `referenceNote` required, trim length 1–500. Sets `paid`, `paid_at`, `reference_note`. Lines stay linked. Statements whose positive lines are all on `paid` payouts become `paid`.
- `reject`: from `pending_approval` or `approved`. Sets `rejected`. Sets `payout_id` null on its lines. Does not change statement money.
- Any other transition: 409 `{ "error": "invalid_transition" }`.
- Audit action `payout_approve`, `payout_paid`, or `payout_reject`.

`POST /api/admin/affiliates/[id]` body:

```ts
{
  action: "approve" | "pause" | "ban" | "activate" | "make_director" | "clear_fraud"
  termMonths?: number | null
  commissionRateBps?: number
  parentAffiliateId?: string | null
  w9Status?: "missing" | "received" | "not_required"
  referralId?: string
}
```

- `approve` sets status `active` (from `pending` or `paused`).
- `pause` / `ban` / `activate` set that status. `ban` also sets every `active` referral to `flagged_fraud` with reason `affiliate_banned`.
- `make_director` sets `tier = 'director'`. Apply `termMonths` (null lifetime, or a positive integer), optional `commissionRateBps` inside 0–10000, optional `parentAffiliateId` which must be another director or null. Do not rewrite `attribution_expires_at` on existing referrals.
- `clear_fraud` requires `referralId`. Sets that referral from `flagged_fraud` to `active` and clears `fraud_reason`. The next recompute of unpaid months includes the user. Paid months stay immutable.
- `w9Status` may be sent with any action.
- Every call inserts `affiliate_audit_log`.

Grep gate before commit: `lib/affiliates` and `app/api/admin/affiliates` and `app/api/affiliates` must not contain `transfers.create`, `stripe.transfers`, or `payouts.create`.

- [ ] **Step 1: Implement the routes and services.**
- [ ] **Step 2: Run** `npm test -- tests/affiliates` and `npm run typecheck`.
- [ ] **Step 3: Commit**

```bash
git add lib/affiliates/payouts.ts app/api/affiliates app/api/admin/affiliates
git commit -m "feat: add manual affiliate payout approval"
```

### Batch 2 acceptance

- Hero fixture: 4500 − 161 − 420 = 3919 net, commission 979 cents.
- Free user with 2000 cents of AI and no charge ever: applied AI 300, net −300, commission 0, carry −300. A second paying user on the same affiliate still contributes their full share. Withdrawable balance equals the paying user's share.
- January 2026 holdback instant is 2026-03-17T00:00:00.000Z. Recompute before that leaves `pending`. Recompute after promotes to `payable`.
- A February refund of a January charge does not edit the January line. It makes February net negative and that user's withdrawable balance 0 even if January is already `payable`.
- A worse recompute of a `paid` month sets `clawed_back` and assigns `clawback_profit_cents` once. Running it again does not double the shortfall.
- Self-referral cases in the unit file all revoke. The 8th signup in an hour is `flagged_fraud` / `velocity` and stays out of commission until `clear_fraud`.
- Payout request under 5000 cents returns 422. Missing W-9 returns 422. A second open request returns 409.
- Approve does not set `paid_at`. Mark-paid requires a reference note. No Stripe transfer function exists under `lib/affiliates` or the affiliate API routes.
- Reject returns linked lines to `payout_id` null.

---

## Batch 3 — Portal, director view, admin console (Phase 12)

### Task 8: Terms, cookie disclosure, footer

**Files:**
- Create: `app/affiliate-terms/page.tsx`
- Modify: `components/legal/site-footer.tsx`
- Modify: `app/cookies/page.tsx`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/affiliates/copy.test.ts`

**Interfaces:**
- Consumes: `LegalShell`, `LEGAL_EFFECTIVE_DATE` from `lib/legal/versions.ts`.
- Produces: a public terms page linked from the footer.

Page uses `LegalShell` like `app/cookies/page.tsx`. File-top comment: `LEGAL DRAFT — counsel must review before public launch.` The comment is not rendered. Do not add a review banner.

Sections, in this order, in plain language:

1. Independent contractor, not an employee. Eldoria can pause or end the agreement.
2. The share is 25% of referred-player net profit unless an admin sets a different rate. Define net profit with the same subtraction list as `computeUserMonthlyNetProfitCents`. Say overhead (hosting, salaries, ads) is not deducted. Include the Hero worked example: a $45 payment, $1.61 processing, $4.20 AI, net $39.19, share $9.79.
3. First click within 60 days, locked at signup, standard term 12 months from signup, director term as written on the account.
4. 45-day hold, $50 minimum, monthly request, human approval, payment by ACH, PayPal, or Wise. Eldoria does not send funds automatically.
5. Refunds and disputes carry forward against that player. Paid months can be adjusted on a later statement.
6. No self-referral. No spam. No bidding on Eldoria brand terms. FTC disclosure duty. Paste-ready sentence: "I earn a commission if you subscribe to Eldoria through my link."
7. Do not market sexual content to anyone under 18. Do not use a real person's likeness. The word "mature" must not appear.
8. Tax forms. US persons need a W-9 before a payout. Others are marked not required by an admin.
9. Contact `privacy@eldoria.app`.

Footer `FOOTER_LINKS` gains `{ href: "/affiliate-terms", label: "Affiliates" }` after the AI Disclosure entry. The existing link is `min-h-11`.

Cookie Policy essential list gains: `eld_ref` — first-party, HttpOnly, 60 days, remembers the affiliate link that was clicked. Not an advertising cookie.

`tests/affiliates/copy.test.ts` reads `app/affiliate-terms/page.tsx`, `app/affiliates/page.tsx`, `components/affiliates`, and `app/r` and expects no match of `/mature|nsfw|21\+|21 years/i`. Add those paths to `USER_FACING_AGE_COPY` in `tests/lib/copy-lint.test.ts` when the files exist.

- [ ] **Step 1: Write the failing copy test, then the page, footer, and cookie paragraph.**
- [ ] **Step 2: Run** `npm test -- tests/affiliates/copy.test.ts tests/lib/copy-lint.test.ts`
- [ ] **Step 3: Commit**

```bash
git add app/affiliate-terms/page.tsx app/cookies/page.tsx components/legal/site-footer.tsx tests/affiliates/copy.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: publish affiliate program terms"
```

### Task 9: `/affiliates` portal

**Files:**
- Create: `lib/affiliates/queries.ts`
- Create: `lib/affiliates/format.ts`
- Create: `app/affiliates/page.tsx`
- Create: `app/api/affiliates/apply/route.ts`
- Create: `components/affiliates/portal.tsx`
- Create: `components/affiliates/statement-cards.tsx`
- Test: `tests/affiliates/dto.test.ts`
- Modify: `app/account/page.tsx` (one link)

**Interfaces:**
- Produces: `AffiliateDashboard` and `DirectorDashboard`. Neither type has an email, name, or story field for a referred user.

```ts
export interface AffiliateDashboard {
  code: string
  tier: "standard" | "director"
  status: "pending" | "active" | "paused" | "banned"
  referralPath: string
  clicks: number
  signups: number
  paidConversions: number
  pendingCents: number
  payableCents: number
  lifetimePaidCents: number
  w9Status: "missing" | "received" | "not_required"
  payoutMethod: string | null
  minPayoutCents: 5000
  months: AffiliateMonthRow[]
  payouts: AffiliatePayoutRow[]
  campaigns: { campaign: string; clicks: number; signups: number; commissionCents: number }[]
}

export interface AffiliateMonthRow {
  yearMonth: string
  status: "pending" | "payable" | "paid" | "clawed_back"
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  commissionCents: number
  players: {
    label: string
    grossExTaxCents: number
    processingCents: number
    aiCostCents: number
    netProfitCents: number
    commissionCents: number
    carryForwardOutCents: number
    freeTierCapApplied: boolean
  }[]
}

export interface DirectorDashboard {
  team: {
    code: string
    status: "pending" | "active" | "paused" | "banned"
    clicks: number
    signups: number
    paidConversions: number
    commissionCents: number
  }[]
}
```

`label` is `Player · ` plus the first 4 hex chars of `hashAffiliateSignal("ua", referredUserId, pepper)` — a stable pseudonym, not the user id and not an email. `processingCents` is `stripeFeeCents + refundCents + disputeCents + disputeFeeCents` for the row display, while the DTO also keeps the raw fields so the tie-out test can use them. `pendingCents` is the sum of `commission_cents` on `pending` statements. `payableCents` is `max(0, computeWithdrawableBalanceCents(...))`. `lifetimePaidCents` sums `paid` payouts. `paidConversions` is the count of distinct referred users with at least one `charge` row and a referral status that is not `revoked`. `signups` counts referrals that are not `revoked`. `clicks` counts `affiliate_clicks`.

`toAffiliateDashboard` is a pure function exported from `queries.ts` so the test can run without a database. The page calls a server loader that builds the same input.

`tests/affiliates/dto.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { toAffiliateDashboard } from "@/lib/affiliates/queries"

describe("affiliate dashboard DTO", () => {
  it("has no email and ties the 25% row to the sum of players", () => {
    const dash = toAffiliateDashboard({
      code: "ada",
      tier: "standard",
      status: "active",
      origin: "https://eldoria.example",
      w9Status: "received",
      payoutMethod: "paypal",
      clicks: 3,
      referrals: [{ id: "r1", referredUserId: "user-1", status: "active", campaign: "tiktok-bio", revoked: false, paid: true }],
      statements: [{
        yearMonth: "2026-01",
        status: "payable",
        lines: [{
          referredUserId: "user-1",
          grossExTaxCents: 4500,
          stripeFeeCents: 161,
          refundCents: 0,
          disputeCents: 0,
          disputeFeeCents: 0,
          aiCostAppliedCents: 420,
          netProfitCents: 3919,
          commissionCents: 979,
          carryForwardOutCents: 0,
          freeTierCapApplied: false,
          payoutId: null,
          statementStatus: "payable",
        }],
      }],
      payouts: [],
      reservedOrPaidCents: 0,
      commissionRateBps: 2500,
      pepper: "test-pepper",
    })
    expect(JSON.stringify(dash)).not.toMatch(/@|user-1|mature/i)
    expect(dash.referralPath).toBe("https://eldoria.example/r/ada")
    expect(dash.months[0].commissionCents).toBe(979)
    expect(dash.months[0].commissionCents).toBe(
      dash.months[0].players.reduce((sum, p) => sum + p.commissionCents, 0),
    )
    expect(dash.payableCents).toBe(979)
    expect(dash.months[0].players[0].label).toMatch(/^Player · [0-9a-f]{4}$/)
  })
})
```

Page behavior:

- `dynamic = "force-dynamic"`. No session → redirect `/login`, the same way `app/admin/page.tsx` does. The login page does not read a `next` query.
- Signed-in user with no affiliate row, or status `pending`: render the apply view, not the dashboard. Copy: "Apply to become an affiliate." Short explanation of the 25% net-profit share, the 45-day hold, and the $50 minimum. Link to `/affiliate-terms`. Checkbox "I agree to the Affiliate Program Terms" required. Button "Submit application" `min-h-11`, posts `POST /api/affiliates/apply` with `{ acceptTerms: true, payoutMethod, payoutHandle }`. Method and handle may be empty at apply time. Success shows "Application received. An admin will review it." Apply inserts `affiliates` with `tier = 'standard'`, `status = 'pending'`, `commission_rate_bps = 2500`, `term_months = 12`, `terms_accepted_at = now`, and a generated code: slug of the user's name when `isAffiliateCode` and unused, otherwise `eld` plus 6 lowercase letters. Reject `@anonymous.eldoria` with 403. Unique `user_id` conflict returns 409.
- `paused` or `banned`: a short status card and no referral link.
- `active`: the dashboard.

Dashboard layout, top to bottom, `max-w-3xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`:

1. Title "Affiliate program". Status pill.
2. Read-only input `text-base min-h-11` with the referral URL, and a "Copy link" button `min-h-11`. Campaign field `text-base min-h-11` placeholder `tiktok-bio`, sanitized live with `sanitizeCampaign`. Preview `…/r/code?c=campaign`. Second button "Copy campaign link".
3. Disclosure box with the FTC sentence and a copy button.
4. Six KPI cards in a `grid grid-cols-2 md:grid-cols-3 gap-3`: Clicks, Signups, Paid conversions, Pending (in 45-day hold), Payable, Lifetime paid. Amounts via `formatUsdFromCents` (`-$0.50` style, absolute cents, sign only when negative). Each card is `panel-ornate p-4`. The number is `font-display text-2xl`.
5. Month breakdown. Under `md`, one card per month. At `md` and up, a table. Columns: Month, Gross revenue, Stripe fees refunds and disputes, AI costs, Net profit, Your 25% share, Status. A line under the table: "Each player is calculated separately. A negative month for one player does not reduce another player's share." When `freeTierCapApplied`, that player card says "Free-player AI cost is capped at $3 this month." Player label is the pseudonym only.
6. Director block only when `tier === "director"`. Heading "Team". Campaign table from `campaigns` (own code, grouped, null campaign labeled "direct"). Team list from `DirectorDashboard.team`: code, status, clicks, signups, paid conversions, their commission. Footnote: "Team commission is theirs. It is not added to your payable balance."
7. Payout. If `payableCents >= 5000` and `w9Status !== "missing"` and method is set and no open payout, button "Request payout" enabled. Otherwise disabled, with the reason in text ("Payable balance is under $50", "A tax form is required before a payout", "Add a payout method"). History list: amount, status, date, reference note when paid.

`formatUsdFromCents(979)` is `$9.79`. `formatUsdFromCents(-300)` is `-$3.00`.

Account page: a `min-h-11` link "Affiliate program" to `/affiliates` near the existing admin link. It is visible to every signed-in account.

Known-device touch: the server page records the current request IP/UA hash into `affiliate_known_devices` for this affiliate (upsert `last_seen_at`). That is the self-referral set.

- [ ] **Step 1: Write `dto.test.ts`, watch it fail, then implement the pure DTO and the page.**
- [ ] **Step 2: Run** `npm test -- tests/affiliates/dto.test.ts tests/affiliates/copy.test.ts`
- [ ] **Step 3: Commit**

```bash
git add lib/affiliates/queries.ts lib/affiliates/format.ts app/affiliates app/api/affiliates/apply components/affiliates/portal.tsx components/affiliates/statement-cards.tsx app/account/page.tsx tests/affiliates/dto.test.ts
git commit -m "feat: add the affiliate portal"
```

### Task 10: `/admin/affiliates`

**Files:**
- Create: `app/admin/affiliates/page.tsx`
- Create: `components/affiliates/admin-console.tsx`
- Modify: `app/admin/page.tsx`

**Interfaces:**
- Consumes: `isAdmin`, the admin routes from Task 7, `getAdminStats` is not required.
- Produces: a server page that redirects like `app/admin/page.tsx`.

The admin DTO may include affiliate email and referred-user email. It is rendered only after `isAdmin()`. Do not import it from `app/affiliates/page.tsx`.

Sections:

1. Queue of `pending` affiliates. Buttons Approve, Pause, Ban. Each `min-h-11`. Approve calls `action: "approve"`.
2. Active roster. Actions: Pause, Ban, Make director. Director form: term months number input `text-base min-h-11` with an adjacent "Lifetime" switch that sends `termMonths: null`, rate in percent that the client converts to bps (`25` → `2500`), parent code select of other directors.
3. W-9 select: Missing, Received, Not required.
4. Button "Recompute last two months" posting `{ }` to the recompute route. Show `promoted` and `clawbacks` from the JSON.
5. Fraud list: referrals with `flagged_fraud`. Show affiliate code, reason, referred email (admin only), attributed time. Button "Clear flag".
6. Payout queue: `pending_approval` then `approved`. Amount, method, handle, affiliate code. Approve. Mark paid with a required reference note input `text-base min-h-11`. Reject. Copy on the page: "Marking paid does not send money. Record the transfer you already made."

`app/admin/page.tsx` gets a link "Affiliates" to `/admin/affiliates` in the header, `min-h-11`.

Mobile: each queue item is a card, not a horizontal-scroll table. At `md` and up a table is fine. Same safe-area padding as the portal.

- [ ] **Step 1: Implement the page and the admin link.**
- [ ] **Step 2: Run** `npm test -- tests/affiliates tests/lib/copy-lint.test.ts` and `npm run typecheck`.
- [ ] **Step 3: Commit**

```bash
git add app/admin/affiliates app/admin/page.tsx components/affiliates/admin-console.tsx
git commit -m "feat: add the admin affiliate console"
```

### Batch 3 acceptance

- Signed-out `/affiliates` redirects to login. A signed-in non-affiliate sees the apply view and the terms link.
- Apply creates one `pending` standard affiliate at 2500 bps and 12 months. A second apply is 409.
- An active affiliate can copy `https://<origin>/r/<code>` and `?c=tiktok-bio`. KPIs match the ledger counts from the DTO test.
- The month card shows Gross → processing (fees, refunds, disputes) → AI → net → 25% share, and the share equals the sum of player lines.
- Director accounts see campaign rows and a team roster whose commission is labeled as not added to their payable balance. Standard accounts do not see the team block.
- Request payout is disabled under $50 and when W-9 is missing. At or above $50 with a tax flag and a method, it creates `pending_approval`.
- Non-admin `GET /admin/affiliates` redirects home. Admin can approve an applicant, promote a director with a null term, recompute, clear a velocity flag, approve a payout, and mark it paid with a note.
- Copy tests fail if any affiliate public file contains "mature", "nsfw", or "21+".
- `JSON.stringify` of `AffiliateDashboard` contains no `@`.

---

## Implementation order

Ship the tasks in this order on one implementation branch: Task 1, Task 2, Task 5, Task 3, Task 4, Task 6, Task 7, Task 8, Task 9, Task 10. Task 5 is before the signup hook because the hook imports `evaluateReferralFraud`. The user-facing batches stay 1 (tasks 1–4 plus the fraud function), 2 (tasks 5–7), 3 (tasks 8–10).

Before coding route handlers, read the Next.js guide under `node_modules/next/dist/docs/` as `AGENTS.md` requires. Match existing route handlers (`app/api/cron/cleanup/route.ts`, `app/admin/page.tsx`) rather than Pages Router APIs.

Verification commands for the implementation PR:

```bash
npm test -- tests/affiliates tests/billing/net-profit.test.ts tests/lib/copy-lint.test.ts
npm run typecheck
npm run lint
```

`npm run coverage` must stay at or above the current thresholds. Do not add Playwright in this wave. iPhone checks are manual or a later wave: 375 and 430 widths, copy control, payout button, admin cards, no horizontal overflow, no input zoom.

## Out of scope

- Stripe Connect transfers, webhooks for `transfer.paid`, and any automatic payout cron.
- Accruing annual subscriptions as twelve monthly slices.
- A second commission for a parent director.
- QR codes, a creative library, statement PDFs, lifecycle email, and director draws.
- Changing Wave 2 ledger writes, fee estimates, or AI price tables.
- Attributing `@anonymous.eldoria` guests or rewriting a referral after signup, other than `clear_fraud` and admin status changes recorded in `affiliate_audit_log`.

## Phase map

| Roadmap phase | Where this plan covers it |
|---|---|
| 9 Data model and terms | Task 2 tables, Task 8 terms, Task 9 apply |
| 10 Referral links | Task 3 `/r/[code]`, Task 4 signup hook, 60-day first click |
| 11 Net-profit engine | Task 5 pure function, Task 6 recompute, Wave 2 readers |
| 12 Dashboards | Tasks 9 and 10. PII stays off the affiliate DTO |
| 13 Holdback and payouts | `holdbackEligibleAt`, payout routes, no transfer call |
| 14 Anti-fraud | `evaluateReferralFraud`, click rate limit, admin fraud queue, terms disclosure |
