# Operational Runbooks

Incident playbooks for Eldoria production. Vercel project
`v0-dungeons-and-dragons-game` (scope `jaden-meyers-projects`), Neon Postgres,
Stripe (Better Auth plugin), xAI for all AI.

## Applying database migrations

Migrations are ordered SQL in `scripts/0NN_*.sql`, tracked in
`schema_migrations`.

```bash
npm run migrate          # apply all pending migrations
npm run migrate:check    # exit 1 if any are pending (used by CI)
```

`DATABASE_URL` is read from `.env.local` (gitignored) via `scripts/env-loader.mjs`.
**Always apply migrations to the target Neon branch _before_ deploying code that
depends on the new columns/tables**, or server actions 500 on missing columns.

## Stripe webhook is failing / subscriptions not updating

Symptoms: a user paid but their tier didn't change; Stripe dashboard shows
failed webhook deliveries.

1. Confirm `STRIPE_WEBHOOK_SECRET` in Vercel matches the live endpoint's signing
   secret (Stripe Dashboard → Developers → Webhooks → the endpoint). The app
   **refuses to boot** if `STRIPE_SECRET_KEY` is set without a webhook secret,
   so a missing secret shows as a build/boot failure, not silent.
2. The endpoint is `…/api/auth/stripe/webhook` (Better Auth plugin). Verify it
   is subscribed to: `checkout.session.completed`,
   `customer.subscription.{created,updated,deleted}`,
   `invoice.payment_{failed,succeeded}`, `charge.dispute.closed` (see
   `scripts/create-stripe-webhook.mjs`). The live Dashboard endpoint must also
   subscribe to `charge.dispute.closed` so dispute outcomes land on
   `billing_revenue_ledger`.
3. `GET /api/health` is the uptime probe (`{ ok, db, buildId }`, `Cache-Control:
   no-store`). Apply migration `021_launch_legal_metering_ledger` before code that
   reads legal columns or the revenue ledger.
4. Redeliver the failed events from the Stripe dashboard. Duplicate deliveries
   are safe — `billing_events` (migration 017) dedups by event id.
5. Check Sentry / `vercel logs` for `billing_event_*` or `dunning_*` entries.

## Google and Apple social sign-in

Optional OAuth providers are enabled only when **both** client id and secret env
vars are set (whitespace-only values count as unset).

| Provider | Env vars | OAuth redirect URI (production) |
|----------|----------|----------------------------------|
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/callback/google` |
| Apple | `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, optional `APPLE_APP_BUNDLE_IDENTIFIER` | `https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/callback/apple` |

1. Register those callback URLs in the Google Cloud Console and Apple Developer
   “Sign in with Apple” service configuration. Local dev uses
   `http://localhost:3000/api/auth/callback/{google,apple}` with matching
   `BETTER_AUTH_URL`.
2. Set the vars in Vercel (Production + Preview as needed) and redeploy. Until
   they are present, login/signup hide the corresponding buttons; email/password
   auth is unchanged.
3. Apple’s `form_post` flow posts from `https://appleid.apple.com` — the app adds
   that origin to Better Auth `trustedOrigins` automatically when Apple creds are
   configured. Keep `BETTER_AUTH_URL` (and `NEXT_PUBLIC_APP_URL` if used) aligned
   with the deployed site URL.
4. Account linking is enabled for Google and Apple so a player with the same
   verified email as an existing password account signs in without duplicates.

## Rotating the Stripe / xAI / auth keys

1. Generate the new key in the provider dashboard.
2. Update it in Vercel: Project → Settings → Environment Variables (set for
   Production + Preview), and in local `.env.local`.
   - **Windows gotcha:** do not pipe values into `vercel env add` from
     PowerShell — it appends `\r` and corrupts the value (this caused a prod
     `BetterAuthError: Invalid base URL`). Use the dashboard or `node`
     `spawnSync` with `input:` to write exact bytes.
3. Redeploy production so the new value is picked up.
4. For the Stripe **webhook** secret specifically: rotating the signing secret
   in Stripe requires updating `STRIPE_WEBHOOK_SECRET` in the same deploy, or
   every webhook fails signature verification.
5. Revoke the old key once the new deploy is verified healthy.

## DM is unavailable / AI errors spike

1. Text calls use `XAI_MODEL` (default `grok-4.20-0309-non-reasoning`) for every
   tier, via `XAI_API_KEY`. `grok-3`, `grok-3-mini`, and `grok-4` are no longer
   the live catalog; retired slugs redirect or fail. Scene images use
   `XAI_IMAGE_MODEL` (default `grok-imagine-image`).
2. Confirm `XAI_API_KEY` is set and funded. A missing key is logged as
   `AI_NOT_CONFIGURED` and shown to the player; it does not crash the server.
   A burst of `dm_unavailable` / `dm_retry` with `rate-limit`/`credit` text
   means the xAI account is throttled or out of funds.
3. The DM retries transient errors twice with backoff; sustained failures fall
   back to a static opening on first turn and surface "Dungeon Master is
   catching their breath" to players.
4. Standard mode sends xAI's `nsfw: decline` guideline. Mature mode omits it
   and uses the consenting-adult romance prompt. xAI's acceptable use policy
   still forbids sexual content involving minors.

## Quota / cost spike investigation

- `/admin` shows monthly AI usage by surface (turn/tts/image) and by model,
  with token totals. Multiply by current xAI pricing for spend.
- Every paid AI surface is metered in `ai_audit_log`; rate limits
  (`lib/security/rate-limit.ts`) cap per-user bursts. The daily cron
  `/api/cron/cleanup` prunes old events, expired invites, and stale rate
  windows.

## Disabling mature content quickly

Mature output requires (server-side, all three): a session created as mature,
a tier with the `mature` perk, AND an account with an attested adult DOB. To
hard-disable globally, gate `tierHasFeature(_, "mature")` to `false` and
redeploy.
