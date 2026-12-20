# Release prep: `eldoria-overhaul` → `main` (R1)

**Prepared:** 2026-12-20  
**Branch tip:** `eldoria-overhaul` @ `1f68e98` (after #156 combat test fix)  
**Scope:** Documentation and local gate only — **do not merge to `main` or change production** until the X-I stream and release owner sign off.

Prod database referenced below: Neon project `viyypbukyfwipddenpcr`, application role `eldoria_app`. Idempotency was verified from SQL (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`, `DROP … IF EXISTS`) and unit tests under `tests/**/migration-*.test.ts`; **no live apply was run against prod in this prep.**

---

## 1. Feature summary (vs `origin/main`)

Roughly **880 files** delta. Major themes:

| Stream | What shipped |
|--------|----------------|
| **X-S / Explore** | `PlayerAction` pipeline, radial menu (E2), region map + travel + fast travel (E3), grid combat engine + overlay UI (E4), shop / loot / inventory (E5), Harbor M1 renderer, pathing, Lyra plate layers (E1). |
| **Content** | Authored explore batches (Harbor, Silkwood, Ashbound, Frosthold, Emberforge, etc.); Sage structural audit (`docs/content-audit-explore.md`). |
| **H2 / Scene board** | Scene band, story text, HUD panels; SceneSpec mock image pipeline (#143) with steamy tier wiring (mocks only in routes). |
| **K / Mature** | Compile-time explicit gate on (#134); Mature Mode + audience parity in engine (#126); account opt-in + attestation audit (DB `027_mature_opt_in.sql`). |
| **M / Quests** | Main-story gates and quest library engine. |
| **N2 / Items** | Catalog, equipment, dice cap; satchel UI cartoon pass (Lyra 04–05). |
| **Cast / World** | `npc-cast` registry, romance leads, emergent NPC core; regions graph, factions, standing (Stream L). |
| **Canon** | `story_memory` world state persistence and validation. |
| **Lyra UI** | Cartoon shell, bonds, dialogue, world-room layers, landing batch 08, journal empty states. |
| **Legal / growth** | Signup legal checkbox column; affiliate campaign links + clicks (`026_affiliate.sql`); guest play (already on `main` through `024` / guest grants). |
| **Auth** | Password-reset / verification links rewritten to public apex in production (`rewriteAuthEmailActionUrl`). |

---

## 2. Local release gate (2026-12-20)

| Step | Command | Result |
|------|---------|--------|
| Lint | `npm run lint` | **Fail** — exit `1`; **5 errors**, 79 warnings. Errors: `react-hooks/refs` in `use-explore-economy-actions.ts`, `scene-portrait.tsx`, `scene-stage.tsx`; `prefer-const` in `tests/game/explore/travel.test.ts` (2). Warnings are mostly unused vars / `no-img-element`. |
| Typecheck | `npm run typecheck` | **Pass** |
| Tests | `npm run coverage` | **Pass** — **428** files, **1897** tests (after #156 end-turn test fix). |
| Production build | `npm run build` | **Pass** — Next.js 16.2.6; expected Better Auth warnings without local secrets. |

Artifacts (this agent run): `/opt/cursor/artifacts/gate-lint.txt`, `gate-typecheck.txt`, `gate-coverage.txt`, `gate-build.txt`.

---

## 3. Supabase / Postgres migrations pending on prod

### What `main` already has

`origin/main` includes through:

- `scripts/024_guest_play.sql`
- `scripts/025_guest_tables_app_grants.sql` (schema id: `025_guest_tables_app_grants`)

Assumption for prod: those ids are already applied on `viyypbukyfwipddenpcr`.

### What `eldoria-overhaul` adds (apply in filename order)

| File | `schema_migrations.id` | Purpose | Idempotency / `eldoria_app` |
|------|------------------------|---------|------------------------------|
| `scripts/025_signup_legal_checkbox.sql` | `025_signup_legal_checkbox` | `user.signupLegalCheckboxText` for signup audit | `ADD COLUMN IF NOT EXISTS`; `ON CONFLICT DO NOTHING` on migration row. No new grants. |
| `scripts/026_affiliate.sql` | `026_affiliate` | `affiliate_campaign_links`, `affiliate_campaign_clicks`, `affiliate_conversions`; hashed IP only | `CREATE TABLE IF NOT EXISTS`, constraint drops before re-add; RLS **enabled** on all three tables; **no `GRANT` / RLS policies for `eldoria_app`** (server likely uses owner connection via `DATABASE_URL`). Covered by `tests/affiliates/migration-026.test.ts`. |
| `scripts/027_mature_opt_in.sql` | `027_mature_opt_in` | `user.matureOptIn`, `user.matureAttestedAt`; `explicit_attestation_audit`, `explicit_usage_daily` | Idempotent DDL; **`GRANT` + `eldoria_app_all` policies** on audit + usage tables. `tests/mature/migration-027.test.ts`. |
| `scripts/028_guest_tables_app_grants.sql` | `028_guest_tables_app_grants` | Same grants/policies as main’s `025_guest_tables_app_grants` | Safe **re-apply** if prod already ran `025_guest_tables_app_grants` — duplicate `GRANT` / `DROP POLICY IF EXISTS` / `CREATE POLICY`. New migration id only. |

**Naming note:** Release talk sometimes says “025 affiliate / 026 mature”; on this branch the exact files are **`026_affiliate.sql`** and **`027_mature_opt_in.sql`**. Signup legal is **`025_signup_legal_checkbox.sql`** (not on `main`).

**Runner:** `npm run migrate` (or `node scripts/apply-migrations.mjs`) against prod URL as a role that can run DDL and insert into `schema_migrations`. Confirm pending set with `npm run migrate:check` immediately before apply.

**Pre-apply checklist**

1. Backup / branch Neon or run in a maintenance window.  
2. `migrate:check` lists only the four ids above (plus `028` if `025_guest` already applied).  
3. After apply, smoke-test: guest consent write, mature opt-in save, affiliate link create (admin), reset email link host.

---

## 4. Vercel environment variables (names only)

Compared `origin/main` → `eldoria-overhaul` (`process.env` usage + `.env.example`):

| Variable | Notes for release |
|----------|-------------------|
| `LEGAL_GATE_EXPLICIT_ENABLED` | **Required** at runtime when compile gate is on. Set to `true` in Production (and Preview if testing Mature text). `false` is the kill-switch. Documented in `.env.example`. |
| `OWNER_EMAILS` | Comma-separated owner emails for `/admin/referrals` and similar. Optional but expected in prod for ops. |

No new **required** secrets beyond what `main` already uses (`DATABASE_URL`, `BETTER_AUTH_*`, `XAI_API_KEY`, Stripe keys, etc.). Existing optional knobs still apply:

| Variable | Relevant to R1 |
|----------|----------------|
| `STEAMY_IMAGES_ENABLED` | See flags below (optional env; not added to `.env.example`). |
| `LEGAL_GATE_MATURE_VISUALS` | Mature visuals gate (existing pattern in `mature-visuals-gate.ts`). |
| `NEXT_PUBLIC_APP_URL` / `BETTER_AUTH_URL` | Public origin for OAuth and email link rewriting. |
| `OPENROUTER_API_KEY`, `MATURE_MODEL`, … | Mature narration when opt-in + region allow. |

**Never commit or paste values in docs or chat.**

---

## 5. Feature flags

### `LEGAL_GATE_EXPLICIT_ENABLED`

- **Compile-time:** `true` in `lib/ai/mature-explicit-gate.ts` (explicit sexual narration code path is built in).  
- **Runtime:** Must be `process.env.LEGAL_GATE_EXPLICIT_ENABLED === "true"` **and** US-eligible region (`explicitTextAllowed`).  
- **Release default:** Set Vercel **Production** `LEGAL_GATE_EXPLICIT_ENABLED=true` when promoting this branch (after legal sign-off).

### `STEAMY_IMAGES_ENABLED`

- **Compile-time default:** on (`lib/ai/mature-images.ts` → `STEAMY_IMAGES_ENABLED = true`).  
- **Runtime opt-out:** set env `STEAMY_IMAGES_ENABLED=false` to disable steamy tier image generation without redeploying compile-time off.  
- **Not** the same gate as explicit text or mature visuals; still requires player/account eligibility chains where implemented. Scene routes use **mocks** in CI/overhaul for image gen.

---

## 6. Reset-link domain fix

**Problem:** Better Auth sometimes builds password-reset and verification URLs from the Vercel deployment host (e.g. `v0-dungeons-and-dragons-game-silk.vercel.app`) when `BETTER_AUTH_URL` is unset or misaligned.

**Fix:** `lib/auth/auth-email-url.ts` → `rewriteAuthEmailActionUrl()` forces link host to `configuredPublicAppOrigin()` in **production** (default apex `https://eldoriarealms.app`). Wired in `lib/auth-server.ts` for reset and verification emails.

**Tests:** `tests/auth/auth-email-url.test.ts` (silk preview host → `eldoriarealms.app`).

**Release action:** Ensure Production `BETTER_AUTH_URL` and/or `NEXT_PUBLIC_APP_URL` point at `https://eldoriarealms.app` (or intentional staging), then send a test reset from prod after deploy.

---

## 7. QA checklist (Juno)

Use **390×844** (iPhone) for explore where noted. Billing pages must show **no “Mature” marketing wording** (product is PG-13 positioning on `/pricing` etc.; Mature is opt-in inside account/game).

- [ ] **Guest play** — Play without account; consent checkbox; turn cap; no crash on resume.  
- [ ] **Sign-up** — Email signup; legal checkbox text stored; verification email link opens on **eldoriarealms.app** (not preview URL).  
- [ ] **18+ gate** — Underage blocked; adult path continues.  
- [ ] **Mature opt-in** — Settings/account flow; attestation; explicit content only when opted in + region allows; off when toggled off.  
- [ ] **Explore M1 Harbor @ 390×844** — Walk docks; hotspots; radial actions; no layout overflow; Lyra plates load.  
- [ ] **Combat** — Trigger dock fight; move/attack/end turn; victory/defeat; PG-13 violence lines on standard mode.  
- [ ] **Shop** — Buy/sell in Harbor shop; inventory updates; loot popup.  
- [ ] **Map / travel** — Region map open; travel between harbor locations; fast travel if unlocked; clock advances.  
- [ ] **Save and reload** — Session persists; explore state, inventory, quest flags survive refresh.  
- [ ] **Billing pages** — `/pricing`, checkout, account billing: no inappropriate “Mature” labeling; Stripe test/l live per environment.

---

## 8. Known follow-ups (not blocking doc)

1. **Lint errors** (5) on overhaul-only files — fix before treating lint as green in CI.  
2. **026 affiliate RLS** — Tables have RLS on without `eldoria_app` policies; confirm app DB role matches how Drizzle connects in prod.  
3. **X-I stream** — Still in flight elsewhere; keep `main` / prod unchanged until coordinated release.

---

## 9. Suggested promotion order (when approved)

1. Apply pending SQL migrations on `viyypbukyfwipddenpcr`.  
2. Set `LEGAL_GATE_EXPLICIT_ENABLED` (+ `OWNER_EMAILS` if needed) on Vercel Production.  
3. Merge `eldoria-overhaul` → `main`; deploy; run Juno checklist on Production.  
4. Monitor Sentry, Stripe webhooks, and `explicit_usage_daily` / affiliate click pipelines.