# Eldoria rebuild QA — automated playtest harness

WS-8 owns this harness. It plays the live game in Chromium against a local Next server. It does not edit app or lib code.

## Run

```bash
node scripts/playtest/run.mjs
```

One project:

```bash
node scripts/playtest/run.mjs --project=desktop-guest
```

The runner starts `next dev` on `http://localhost:3317` unless `PLAYWRIGHT_BASE_URL` is already set. Screenshots, FPS samples, and the JSON report land in `test-results/playtest-artifacts/` and `test-results/playtest-results.json`.

Projects:

| Project | Viewport | Persona |
|---|---|---|
| `desktop-guest` | 1280×800 | guest |
| `desktop-signed-in` | 1280×800 | signed in |
| `phone-guest` | 390×844, touch | guest |
| `phone-signed-in` | 390×844, touch | signed in |

Legacy specs under `tests/e2e/*.spec.ts` stay on the `chromium` project and are not part of this playtest run.

## LLM mock ($0, never OpenAI)

Playtests must not call OpenAI, xAI, Anthropic, or OpenRouter.

The app already has an env-gated mock:

- `ELDORIA_DEV_HARNESS=1` and `NODE_ENV !== "production"` swap Postgres for SQLite and call `installOfflineNarrator()`.
- `next build` / `next start` set `NODE_ENV=production`, so the harness **cannot** turn on under `next start`.

Observed on `rebuild/scene-stage` (2026-12-31): with the harness flag on, a live guest turn still reached OpenRouter and returned `DM_UNAVAILABLE` (`Missing Authentication header`). The fetch patch in `lib/dev-harness/offline-narrator.ts` is not intercepting the Next.js 16 / AI SDK request path.

**Seam still needed in app code (out of WS-8 scope):** intercept at the provider client (`createXai` / `createOpenAI` `fetch`) or re-apply the offline narrator after Sentry initializes, and keep that path behind `ELDORIA_DEV_HARNESS=1`.

Until that lands, the playtest runner loads `scripts/playtest/mock-provider.mjs` with `NODE_OPTIONS=--import=...` and `ELDORIA_PLAYTEST_MOCK=1`. The preload:

- answers `openrouter.ai`, `api.x.ai`, `api.openai.com`, and `api.anthropic.com` with canned PG-13 narration and three `[CHOICES]`
- answers image-generation calls on those hosts with a 1×1 PNG data URL so signed-in art does not 503
- blocks every other outbound Node fetch
- unsets real provider keys

This is $0. It is not a production narrator.

## Auth (no hardcoded secrets, no SQL)

Signed-in runs use one of:

1. **Dev harness** (default with `next dev`): `GET /api/dev-harness?as=signed-in&next=/` sets a Better Auth session cookie for the synthetic `dev-harness-signed-in-user`.
2. **Env QA credentials**: `ELDORIA_QA_EMAIL` and `ELDORIA_QA_PASSWORD` log in through `/login`.

Guest runs reset cookies with `GET /api/dev-harness?as=guest&next=/`, then complete the 13+ gate.

Signed-in harness users see the “Updated legal terms” dialog until they press **I agree**. The harness accepts that dialog, then starts **Play Eldoria**. Free signed-in accounts keep one saved adventure, so later tests press **Continue** on that tale.

The guest save nudge (“Save your story”) appears at turn 3. The cap flow dismisses **Not now**, spends the last guest turn, and expects **Guest turns used up** with **Create free account**.

Use host `localhost`, not `127.0.0.1`. The harness redirect `Location` is `http://localhost:<port>/`, and the session cookie is host-only.

Do not run SQL. The harness store is a local SQLite file under `/tmp/eldoria-playtest/` so Playwright cannot wipe it with `test-results/`.

## Global assertions (every checkpoint)

- zero `console` errors and page errors
- zero same-origin 4xx/5xx asset requests (`/images`, `/models`, `/api/art`, fonts, scripts, styles)
- zero overlapping interactive elements (bounding-box intersection). Nested controls and a scene walk target that fully contains labeled hotspots are ignored; partial HUD collisions still fail.
- FPS sampled from `[data-testid=world-canvas][data-fps]` or `window.__ELDORIA_WORLD_FPS` when the canvas is mounted
- screenshot saved under `test-results/playtest-artifacts/<project>/<test>/<step>.png`

Mature Mode is inspected read-only. The suite never toggles it.

## Flows

| Flow | Projects | Cutover dependency |
|---|---|---|
| Landing → start, opening under 3s | all | live landing + play route |
| Harbor walk, Nerissa dialogue, numbered choice, free action | all | E1 WorldCanvas + WS-5 + dialogue overlay |
| Map travel, exit travel, locked Rivervale with no turn spent | all | WS-5 mount of MapDrawer + E1 exits |
| Pick up salt glass bead, confirm inventory | all | E1 item hotspot + inventory test ids |
| Main quest past `trace-buyer` with Lord Cael | signed-in | map to Maren Manor + quest-step |
| Combat to victory, loot in pack | signed-in | E4 combat in live play |
| Save, reload, resume location and quest step | all | live save path |
| Guest turn cap prompts signup | guest | live `GUEST_TURN_CAP` (4) |
| Mature Mode present and gated | all | settings panel |

Flows whose live play surface is missing the contract test ids call `test.fixme` with the missing ids and the workstream that must land them.

## Test ids other workstreams must expose

Use `data-testid` exactly as written. Optional data attributes are listed beside the id.

### Landing and creator

| Test id | Component | Notes |
|---|---|---|
| `landing-play` | landing Play Eldoria control | |
| `guest-age-gate` | guest 13+ gate | |
| `guest-age-accept` | gate checkbox | |
| `guest-age-continue` | gate Continue | |
| `hero-name` | creator name field | |
| `hero-quick-start` | Quick start & play | |

Until these exist, the harness falls back to the current accessible names so landing/start can still run.

### Play shell (WS-4 / WS-5)

| Test id | Component | Notes |
|---|---|---|
| `game-shell` | `GameShell` | already on the shell preview |
| `location-plaque` | HUD place name | already on look A HUD; mount in live play |
| `play-opening` | opening prose root | |
| `story-feed` | story feed | already on `StoryFeed` |
| `story-choice-card` | numbered choice | already on `ChoiceCards`; include visible 1-based index |
| `story-composer` | composer root | already on `StoryComposer` |
| `story-composer-input` | free-action field | already on composer |
| `story-composer-send` | send | already on composer |
| `dialogue-overlay` | NPC conversation overlay | GameShell uses `data-shell-overlay="dialogue"` today; add this test id |
| `dialogue-choice` | numbered dialogue choice | |
| `map-open` | control that opens the map | |
| `inventory-open` | control that opens the pack | |
| `inventory-panel` | pack panel | |
| `inventory-item` | one item row; `data-item-id` | |
| `quest-step` | current main-quest step; `data-step-id` | |
| `turn-counter` | turn meter | already on `TurnCounter` |
| `settings-open` | settings button | |
| `mature-mode-toggle` | Mature Mode switch; `data-gated="true"` when the viewer cannot enable it | |
| `save-exit` | save and exit | |
| `guest-cap-prompt` | guest cap dialog | |
| `guest-cap-signup` | signup CTA on that dialog | |
| `combat-panel` | combat strip | already on `CombatPanel` |
| `combat-action-card` | Attack / Spell / Defend / Flee | already on combat UI |
| `combat-outcome` | victory / defeat banner | |

### Map (WS-6)

| Test id | Component | Notes |
|---|---|---|
| `map-drawer` | `MapDrawer` | already present |
| `map-place` | each place button; `data-location-id` | today uses `data-map-place` only |
| `map-lock-badge` | locked pin | already present |
| `map-travel-status` | travel / lock feedback | already present |

Locked Rivervale must use the Rivervale label and must not spend a turn.

### World (E1 / E2 / E3)

| Test id | Component | Notes |
|---|---|---|
| `world-canvas` | `WorldCanvas` root | set `data-fps` to the sampled frame rate; optional `window.__ELDORIA_WORLD_FPS` |
| `world-hotspot-nerissa-tide` | Nerissa hotspot | Harbor Docks `nerissa-tide` |
| `world-hotspot-salt-glass-bead` | salt glass bead | `i-salt-glass-bead` |
| `world-exit` | each exit; `data-exit-id`, `data-to-location-id` | |

WorldCanvas must stay lazy (`ssr: false`). Click and tap both walk.

## CI

Do not add this suite to required CI. It needs a local Next server, the harness or QA credentials, and Chromium. Keep the existing on-demand e2e job unchanged.

## Results on rebuild/scene-stage

Run on 2026-12-31 against `rebuild/scene-stage` at `03b5adf`, with `node scripts/playtest/run.mjs`.

**34 tests: 0 passed, 18 failed, 16 skipped (`test.fixme`).** No OpenAI calls. The mock preload answered narration (`dm_ttft` a few ms, canned quay text). Signed-in `/api/art/archetype.enchantress` returned 200 after the mock image stub. Guest art returned 401 (`Sign in required`). WorldCanvas was not mounted, so FPS was not sampled.

Opening budget (measured after creator, before global checks):

| Project | Opening |
|---|---|
| desktop-guest | 1738ms, under 3s |
| phone-guest | 1658ms, under 3s |
| desktop-signed-in | 21ms (Continue on the existing tale) |
| phone-signed-in | 395ms (Continue on the existing tale) |

| Flow | desktop-guest | desktop-signed-in | phone-guest | phone-signed-in |
|---|---|---|---|---|
| Rebuild test-id contract | fail: 12 ids missing | fail: same | fail: same | fail: same |
| Landing → opening | fail: overlap, guest art 401 | fail: overlap | fail: overlap | fail: overlap |
| Harbor walk, Nerissa, choice, free action | fixme: no WorldCanvas / dialogue ids | fixme | fixme | fixme |
| Map travel, exit, locked Rivervale | fixme: no map-open / map-drawer / world-exit | fixme | fixme | fixme |
| Pick up salt glass bead | fixme: no item hotspot / inventory ids | fixme | fixme | fixme |
| Quest past trace-buyer | n/a (guest cap) | fixme: no map / quest-step | n/a | fixme |
| Combat to victory + loot | n/a | fixme: no combat-panel in live play | n/a | fixme |
| Save, reload, resume | fail: overlap, guest art 401; location and quest text matched | fail: overlap; resumed at Harbor Docks | fail: overlap; resumed | fail: overlap; resumed |
| Guest turn cap prompts signup | fail: overlap, guest art 401; **Guest turns used up** and **Create free account** appeared at 4/4 | n/a | fail: overlap; cap prompt appeared | n/a |
| Mature Mode present and gated | fail: switch is enabled for a guest | fail: overlap; switch and 18+ helper present, not toggled | fail: switch enabled | fail: overlap; not toggled |

Live play is still the pre-cutover board. Explore hotspots overlap each other, and on the phone story controls overlap the dock. Those collisions are product failures, not missing harness steps.

Missing live-play ids on this run: `game-shell`, `world-canvas`, `location-plaque`, `story-feed`, `story-choice-card`, `story-composer-input`, `dialogue-overlay`, `map-open`, `inventory-open`, `quest-step`, `settings-open`, `mature-mode-toggle`.
