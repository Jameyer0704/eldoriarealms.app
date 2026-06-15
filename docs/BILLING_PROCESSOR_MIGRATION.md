# Billing Processor Migration Plan (Jay handoff)

**Status: strategic decision required — this is the single most important
business risk in the improvement plan.**

## The risk

Eldoria sells Mature Mode (explicit adult content). Stripe's Restricted
Businesses list prohibits "adult content and services." The live Stripe account
can be terminated **with funds held in reserve** if Stripe's review flags the
adult product. This is existential, not theoretical.

## What's already done (code side)

The billing layer is built behind a processor-agnostic seam so a swap doesn't
touch game logic:

- **Tier resolution** reads the `subscription` table (`lib/billing/quota.ts`),
  not the Stripe SDK. Any processor that writes active subscription rows works.
- **Webhook handling** is normalized through `lib/billing/processor.ts`
  (`handleBillingEvent` + `claimBillingEvent` idempotency). A new processor
  needs only a route that normalizes its events to `{id,type,processor,userId}`.
- **`BillingProcessor` interface** + `stripeProcessor` adapter document the seam.
- Plans/prices/perks live in `lib/billing/plans.ts`, processor-independent.

## What Jay must decide

1. **Pick an adult-friendly processor.** Evaluate:
   - **CCBill** — long-standing adult-industry processor, high fees, robust.
   - **Segpay** — adult-friendly, good for subscriptions, EU + US.
   - **Verotel / CardBilling** — EU-based, adult-friendly.
   - **Epoch** — adult-industry billing aggregator.
   Compare: per-transaction fees, payout schedule, reserve %, subscription/
   dunning support, webhook quality, supported countries.

2. **Decide the split.** Option A: move everything to an adult processor.
   Option B: keep Stripe for Standard-only accounts and route Mature accounts
   to the adult processor (more complex, lowers Stripe risk but doesn't remove
   it — Stripe ToS covers the business, not just the transaction).

3. **Stripe Tax / sales-tax registration** decision once a processor is chosen.

## Migration steps (once a processor is chosen)

1. Implement `BillingProcessor` for the new provider; add a webhook route that
   verifies signatures and calls `handleBillingEvent`.
2. Create products/prices in the new processor matching `lib/billing/plans.ts`
   lookup keys; set the price-id env overrides.
3. Map the new processor's subscription lifecycle to writes into the
   `subscription` table (plan, status, periodEnd, cancelAtPeriodEnd).
4. Run both processors in parallel during migration; migrate active
   subscribers at renewal.
5. Update `/pricing` checkout and `/account` cancel flows to the new provider's
   hosted pages.

## Interim mitigations

- Keep Mature Mode strictly age-gated (done: server-side DOB attestation).
- Content Policy prohibits illegal content and is linked from checkout (done).
- Do not advertise explicit content in Stripe-visible metadata or product names.
