# Explore Mode — engine architecture plan

Planning only. No product code in this document's PR.

Feature (Jaden via Leo): explorable 2D scenes with a movable avatar, tappable hotspots with radial action menus, a world map with location travel, and dual input — click/tap actions **or** typed text — both feeding the same AI DM. Ships inside the `eldoria-overhaul` release.

**Tree read:** `eldoria-overhaul` `6cf37c2` (Cartoon Journal and Quests UI, `#114`). Stream **H** is still in flight as open PR `#112` (`cursor/stream-h-integration-3a05` → `eldoria-overhaul`). Re-read H-owned files after H merges.

**Spec status:** `explore-mode-spec.md` is **not** in `/cursor/stores/bot/eldoria/` yet (Wren). Lyra's scene art/UI spec for Explore Mode is also absent. This plan uses the live engine, `world-bible.md`, `art-direction.md` §8.11 / §9.2 / §10.1f, Sage location JSON, and the assumptions listed in §10. Open questions are in §12.

Branch from and merge into `eldoria-overhaul`. Do not open stream PRs against `main`. Gate: lint, typecheck, tests, `next build`; no new failures vs the `eldoria-overhaul` baseline. `$0` spend. Guests always PG-13. Prices / refunds / US-only paid terms unchanged.

---

## 0. What exists today (read, do not rewrite)

| Surface | Live behavior |
|---|---|
| Play loop | Free-text `action` string → `POST /api/dm/stream` (`parseDmStreamFields`) → `sendPlayerAction` → `sanitizePlayerAction` → `processPlayerAction`. Board send path is `handleSendAction` in `components/game-board.tsx`. |
| DM routes | `app/api/dm/route.ts`, `stream/route.ts`, `narrate/route.ts`. Auth: `requirePlayUser`. Client `nsfwMode` is ignored in favor of server `tableNarrationMode` / `resolveEffectiveContentMode`. |
| Guest cap | `GUEST_TURN_CAP = 4` in `lib/billing/guest-turns.ts`, enforced from `checkAiQuota`. IP daily cap 12. |
| Content mode | PG-13 default. Mature requires sign-in, 18+ DOB, account opt-in, recorded attestation, mature session (`isMatureNarrationEligible`). Guests never mature. Explicit text stays behind `LEGAL_GATE_EXPLICIT_ENABLED` (false) plus `lib/ai/mature-*`. |
| Locations (runtime) | `lib/game/locations.ts` — 8 Harbor `LocationDef`s, rooms, exits, presence. Saved docks name stays `Lantern Quay`. |
| Locations (authored) | `lib/content/authored/loader.ts` + `schemas.ts`. `locationRecordSchema` is `.passthrough()`. Repo batches: `content/eldoria/locations/batch-01-harbor.json`, `batch-02-rivervale.json`. Sage source of truth also lives in the bot store `content/locations/*.json` (includes `batch-03-llerivalen.json`). |
| Room UI | `lib/game/room-actions.ts` — chips, locked exits (`"Not yet. Something still bars the way."`), `roomFlags`. |
| Quests | `lib/game/quests/**`. `questProgress` + `questFlags` **as a string array**. |
| Flag dual-read | `lib/game/location-presence.ts` and `room-actions.ts` still read `questFlags` as a **boolean map**. Explore unlocks must accept **both** shapes. |
| Clock | `lib/game/world-clock.ts` — `dawn\|morning\|afternoon\|dusk\|night`, 3 turns per step. |
| Plates | `lib/art/eldoria-plates.ts` + `components/art/location-plate.tsx` already crossfade (~720ms) and honor reduced motion. Repo plates are painted 1280×720 under `public/images/eldoria/locations/` with **no** `-mobile` crops. Cartoon day/night + 720×1280 mobile crops live in the bot store `assets/cartoon/locations/` and are **not copied** into the repo yet (`art-direction.md` §10.1f target: `public/images/eldoria/cartoon/locations/`). |
| Avatar art | Creator layers at `public/assets/cartoon/creator/` (1024×1536). Composite: `CartoonPaperDoll` + `lib/game/cartoon-creator.ts`. Pose feet keypoint y=1469. |
| Map | `components/game/world-canvas.tsx` is a painted atlas / local chart, not a walkable scene. Travel today is `travelPrefill(name)` → `"I set out for {clean}."` |
| Satchel / Grimoire | `components/satchel/**`, `components/grimoire/**`. Give/Use/Inspect and spell cast already exist as UI; Explore radial **Use** / **Cast** must call those flows, not invent a second inventory. |
| Save | `game_sessions.story_memory` jsonb. Latest SQL migration on this tree: `scripts/026_affiliate.sql`. |
| Visual world | `art-direction.md` §8.11: mobile scene band 38dvh; Explore Mode needs a **taller** explorable stage (assumption A1). H11 still applies: scene never hides text or controls. |
| Renderer deps | No PixiJS, no canvas game loop. Hair recolor already uses Canvas2D offscreen. Next `^16.2.6`. |

H reserved until `#112` merges (do not edit): engine/narration (`app/actions/game-engine-actions.ts`, `app/api/dm/**`, `lib/ai/dm-context.ts`), `components/game-board.tsx`, `app/globals.css`, image routes (`app/api/art/**`, `app/api/generate-scene/**`, `app/api/generate-portrait/**`), plus the rest of H's list (`game-room.tsx`, `world-scene.tsx`, `narration-panel.tsx`, `layout.tsx`, …).

---

## 1. Renderer choice

Compare for a **mobile-first 390×844** point-and-click scene: one background plate, one paper-doll avatar, ≤12 hotspots, camera pan, day/night crossfade, React radial menu. Vercel Hobby, Next.js App Router.

| | PixiJS | Plain Canvas2D | DOM/CSS layers |
|---|---|---|---|
| Bundle | `pixi.js` is a large client dependency (hundreds of KB min+gzip) on top of the current play bundle. | ~0 extra deps. | ~0 extra deps. Matches `LocationPlate`, `CartoonPaperDoll`, satchel sheets. |
| Mobile perf | WebGL context + texture upload of 1280×720 / 720×1280 plates. Fine on modern iPhones; extra GPU memory; context-loss on tab background. | 2D blit is enough for one plate + one doll, but we would reimplement hit-testing, focus, and a11y. | Browser compositor handles pan (`transform`) and opacity crossfade. One `<img>` plate + layered doll. Pause when `document.hidden`. |
| Hit targets ≥44px | Must draw invisible sprites or overlay DOM anyway. | Same: overlay DOM for 44px targets. | Native buttons/hotspots, 44×44 minimum, VoiceOver labels. |
| Next.js SSR | Must `dynamic(..., { ssr: false })`. Pixi touches `window`/WebGL. | Same client-only mount. | Client Component is enough. Optional `next/dynamic` to keep Explore off the first play JS chunk. |
| Vercel Hobby | Larger client JS; no server win. | Neutral. | Neutral. Static WebP plates already fit Hobby. |
| Day/night | Two textures + ticker fade. | Two canvases or manual alpha. | Existing `LocationPlate` crossfade; extend for mobile crop. |
| Avatar | Would rasterize the paper-doll to a texture every look change. | Same rasterize, or draw layers each frame. | Reuse `CartoonPaperDoll` as DOM layers; CSS walk-bob. |

**Recommendation: DOM/CSS layers.** Explore Mode is a illustrated point-and-click stage, not a sprite battler. The radial menu, typed composer, satchel, and grimoire are already React. Putting the scene in DOM keeps 44px targets, SSR/hydration simple, and the Hobby bundle flat. Revisit Pixi only if a later boss-fight or particle-heavy scene needs a real ticker (Stream R), and even then keep Explore itself on DOM.

Implementation notes:

- Client Component `ExploreStage`. Do not import it from a Server Component without a client boundary.
- Camera: wrapper `overflow: hidden`; inner world `transform: translate3d(...)`; `touch-action: none` on the stage only.
- Prefer Lyra `-mobile` 720×1280 plates under 768px (`sizes="100vw"`). Desktop uses 1280×720.
- `next/image` with `unoptimized` is already the plate pattern (`LocationPlate`); keep it so cartoon WebPs are not recompressed on Hobby.
- Reduced motion: snap camera, skip walk interpolation, crossfade ≤160ms (`art-direction.md` §8.11).

---

## 2. Scene model + JSON schema

### 2.1 Do not break Sage's loader

`locationRecordSchema` already `.passthrough()`. Adding **required** keys would fail `loadAuthoredLocations`. Explore data therefore lives in a **sidecar**, keyed by Sage location id, not inside the location batches.

```
content/eldoria/explore/batch-01-harbor.json   # array of ExploreScene
```

Loader addition (new module, existing `loader.ts` stays valid):

- `lib/game/explore/schema.ts` — Zod
- `lib/game/explore/load-scenes.ts` — reads `content/eldoria/explore/*.json`, validates, indexes by `locationId`
- Optional later: if a location record carries `explore_scene_id`, treat it as a hint; absence is fine

`loadAuthoredLocations()` output is unchanged. Cross-ref: every `ExploreScene.locationId` must match a loaded location `id` **or** `repo_id` (Sage uses kebab `loc-harbor-docks`; runtime Harbor uses `loc_harbor_docks`). The scene file stores both:

```ts
locationId: "loc-harbor-docks"      // authored kebab id
repoLocationId: "loc_harbor_docks"  // runtime LocationId when one exists
```

Rivervale / Llerivalen scenes may ship with `repoLocationId` omitted until L expands `lib/game/locations.ts`. Explore still runs off the authored id + sidecar.

### 2.2 Why a path graph, not a navmesh

Harbor plates are single painted views with a few rooms (`pier`, `taproom`, `pear_walk`). A navmesh is wasted authoring cost and hard to keep aligned when day/night share a viewpoint. Use a **waypoint graph**:

- Nodes sit on walkable ground in **normalized plate space** `0..1` (same numbers for desktop 16:9 and mobile 9:16 **center crop** — see §7).
- Edges are undirected walks.
- Hotspots and exits snap to a node (`anchorNodeId`) so tap-to-hotspot walks first, then opens the radial.

If Wren later needs free walk on a wide plate, add an optional `walkablePolygon` and keep the graph as the fallback. Do not block v1 on navmesh.

### 2.3 Schema (v1)

Coordinates are fractions of the **desktop 1280×720** plate. Mobile 9:16 is a center crop of that plate (§10.1f), so the same `x,y` map through the crop transform in `lib/game/explore/plate-space.ts`.

```ts
type ExploreScene = {
  id: string                         // kebab, e.g. "explore-harbor-docks"
  locationId: string                 // Sage location id
  repoLocationId?: string            // loc_harbor_docks when mapped
  plateSlug: string                  // "harbor-docks" → location-{slug}-{time}[-mobile].webp
  spawn: { nodeId: string; facing: "left" | "right" }
  nodes: { id: string; x: number; y: number }[]          // 0..1
  edges: { a: string; b: string }[]
  hotspots: ExploreHotspot[]
  exits: ExploreExit[]
  npcAnchors?: { npcId: string; nodeId: string; hotspotId?: string }[]
}

type ExploreHotspot = {
  id: string                         // kebab, unique in scene
  label: string                      // "Tide register"
  kind: "inspect" | "talk" | "take" | "use" | "exit" | "custom"
  shape:
    | { type: "bbox"; x: number; y: number; w: number; h: number }
    | { type: "polygon"; points: [number, number][] }
  anchorNodeId: string
  radial: RadialAction[]             // 2–6 entries; each tap target ≥44px
  conditions?: ExploreCondition
  roomActionId?: string              // maps to LocationDef.rooms[].actions[].id when present
  npcId?: string
  itemId?: string
  rating?: "pg13" | "mature"         // default pg13; mature hotspots hidden unless eligible
}

type RadialAction = {
  id: string
  type: ExploreActionType            // §5
  label: string                      // "Inspect", "Talk", "Take", "Use", "Travel"
  itemId?: string                    // required for use/take when known
  spellId?: string
}

type ExploreExit = {
  id: string
  toLocationId: string               // Sage id
  label: string
  hotspotId: string
  turns: 0 | 1
  hidden?: boolean
  revealFlag?: string
  lockedUntil?: string               // quest flag
}

type ExploreCondition = {
  questFlag?: string
  questStep?: string                 // "quest-id:step-id"
  itemId?: string
  time?: Array<"dawn"|"morning"|"afternoon"|"dusk"|"night">
  minStage?: { npcId: string; stage: string }
  matureMode?: boolean
}
```

Hit target rule: even if the painted bbox is smaller, the **interactive** rect expands to at least 44×44 CSS px at 390 width. Overlapping hotspots: nearest center wins; long-press is unused in v1.

Harbor v1 content: one scene per current `LOCATIONS` entry (8). Rooms become hotspot clusters on the **same** plate (the live plates are one view per location, not per room). Room ids from Sage (`pier`, `under_pier`, …) become hotspot groups via `anchorNodeId`.

Fallback when a location has **no** sidecar: Explore Mode stays off; the current text + chip UI remains. Do not invent hotspots at runtime.

### 2.4 Conditions

Evaluate client-side for visibility **and** server-side before a DM turn:

- Hidden if `conditions` fail (except locked exits, which stay visible with locked copy).
- `rating: "mature"` hotspots omitted unless `isMatureNarrationEligible`.
- `filterByContentRating` already drops mature authored records in PG-13; apply the same to explore sidecars.

---

## 3. Avatar movement

**Input:** tap/click on walkable ground or a hotspot. Typed `"I walk to the tide register"` is a DM turn, not a local path (the DM may move the fiction; local avatar follows `story_memory.explore` after persist — see §6).

**Pathing:** nearest node to tap → A* (tiny graphs, ≤24 nodes) → interpolate along edges at constant speed (~180 px/s at 390 width). Avatar feet sit on the node (`pose-template-keypoints.json` `feet`).

**Camera (mobile):** keep the avatar in the middle 40% of the stage. Pan the plate; clamp to plate edges. Desktop: plate fits width; pan only if the stage is taller than the viewport band.

**Avatar draw:** reuse `resolveCreatorLayers` / `layersForMeta` + `CartoonPaperDoll`. Scale so doll height ≈ 28% of the mobile stage (readable, not covering hotspots). Facing: `scaleX(-1)` when walking left. Idle: existing breathe, disabled under reduced motion. Walk: 2-frame CSS bob; no new walk-cycle art in v1 (assumption A4).

**Busy states:** ignore taps while a DM stream, pending roll, or radial is open. Movement itself does **not** spend a DM turn or guest quota.

**Spawn:** scene `spawn` on first visit; thereafter `story_memory.explore.avatar`.

---

## 4. Radial action menu + React overlay

Stack (back → front), scoped under `components/explore/`:

1. Plate pair (current + incoming) — day/night
2. Optional ambient CSS (max 3, paused when hidden) — skip in v1 unless Lyra supplies layers
3. Hotspot hit layer (transparent 44px buttons, `aria-label={hotspot.label}`)
4. Avatar doll
5. Exit chevrons
6. Radial menu (portal, centered on hotspot, clamped inside 16px gutters)
7. Bottom dock: Explore/Story toggle, composer, map button — primary actions in the bottom third
8. Narration sheet (glass) — does not cover the dock

Radial:

- Opens after the avatar arrives at `anchorNodeId`.
- 2–6 actions on an arc above the hotspot; each ≥44×44; labels from content (`Inspect`, `Talk`, `Take`, `Use`, `Travel`, `Cast`).
- `Use` opens the existing Satchel picker filtered to held items; `Cast` opens Grimoire; neither spends a turn until the player confirms.
- Dismiss: tap outside, Escape, or system back. Focus trap while open.
- Locked exit: no radial travel; toast `"Not yet. Something still bars the way."` (existing copy).

Typed input stays the current `RoleplayInput`. Submitting text **or** confirming a radial action both call one client function `submitExploreTurn({ text?, structured? })` (§5).

Dev preview: `app/dev/explore/page.tsx` (`notFound()` in production), same pattern as `app/dev/text-area/page.tsx`. Does not mount `GameBoard`.

Explore CSS lives in `components/explore/explore.module.css`. Do **not** edit `app/globals.css` (H). Use existing tokens by variable name.

---

## 5. Structured-action API for the DM

### 5.1 Schema

```ts
type ExploreActionType =
  | "inspect"
  | "talk"
  | "use"
  | "take"
  | "travel"
  | "move"      // local-only; never sent to the DM
  | "wait"
  | "cast"
  | "give"

type StructuredExploreAction = {
  type: ExploreActionType
  targetId: string          // hotspot id, npc id, or location id
  itemId?: string
  spellId?: string
  npcId?: string
  toLocationId?: string
}
```

Wire format on the existing stream body (additive, optional):

```json
{
  "sessionId": "...",
  "action": "I inspect the tide register.",
  "exploreAction": {
    "type": "inspect",
    "targetId": "tide-register"
  }
}
```

`action` remains required for backward compatibility. The server **rebuilds** the canonical sentence from the validated structured action and ignores a mismatched client sentence (client `action` is a hint for the transcript only after sanitize).

Canonical sentences (examples):

| type | sentence |
|---|---|
| inspect | `I inspect {label}.` |
| talk | `I talk to {npcName}.` |
| take | `I take {itemName}.` |
| use | `I use {itemName} on {label}.` |
| travel | `I set out for {locationName}.` (same family as `travelPrefill`) |
| wait | existing wait label from `waitActionLabel` |
| cast | `I cast {spell}!` (existing board string) |
| give | `I give {itemName} to {npcName}.` |

Free text with **no** `exploreAction` is unchanged: sanitize → DM.

If both are present, structured wins for mechanics; free text may append a short clause after validation (`max` 280 extra chars) so the player can color the action (`"... and ask who crossed out the names."`). The extra clause still goes through `sanitizePlayerAction` and `fictionLimitViolation`.

### 5.2 Merge into one DM turn

```
tap radial / confirm Use
  → client StructuredExploreAction
  → POST /api/dm/stream { action, exploreAction }
typed composer
  → POST /api/dm/stream { action }          // no exploreAction
```

Server (`validateExploreAction`, pure, then engine hook after H):

1. Auth `requirePlayUser` (unchanged).
2. Load session memory + inventory + scene sidecar.
3. Reject unknown `targetId`, hidden hotspot, failed conditions, missing item, locked travel.
4. Guest: `checkAiQuota` / 4-turn cap — structured turns count the same as typed turns.
5. Content: `isMatureNarrationEligible`; mature-rated hotspot → 400 in standard mode. Guests always standard.
6. `fictionLimitViolation` on the canonical sentence + optional clause.
7. `sendPlayerAction(sessionId, canonicalSentence, false, { exploreAction })` after H extends the signature. Until then, X-A ships the validator + sentence builder only.

Prompt: append a short volatile block (≤300 chars), e.g. `Explore: inspect tide-register at Harbor Docks. Avatar at pier.` Do not send raw client JSON to the model.

Local `move` never hits the DM. Persist avatar position with a cheap server action **or** piggy-back on the next turn. Prefer piggy-back in v1 to avoid a new write path; also write on `travel` / scene change.

### 5.3 Existing gates (must not regress)

- Guest 4-turn limit and IP daily cap.
- PG-13 default; Mature/content-mode in `lib/ai/content-mode.ts` and `lib/ai/mature-*`.
- `sanitizePlayerAction` / tag stripping.
- Dice results still server-only (`[DICE ROLL RESULT]` rejected).
- Party mute, pending roll, spend breaker, rate limits.
- Public copy never names the adult content setting.

Stream body size: `DM_STREAM_MAX_BYTES = 12_000`. Structured payload is small; still validate lengths.

**H owns** `parseDmStreamFields`, the three DM routes, and `sendPlayerAction`. X-A must not edit those files until H is on `eldoria-overhaul`. X-A2 is the hookup slice.

---

## 6. World map + travel + save state

### 6.1 Map

Explore map is a sheet over the scene (`art-direction.md` §8.11 map mode). v1 lists:

- Current location
- Connected locations from Sage `connections` / runtime `exits`
- Discovered list (reuse `buildDiscoveredLocations`, cap 12)

States per pin:

| State | Rule |
|---|---|
| here | current location |
| open | connected, revealed, unlocked |
| locked | `lockedUntil` / quest flag missing — tap shows locked copy, no travel |
| hidden | `hidden` until `revealFlag` |
| distant | known but not connected — travel still allowed as a DM `travel` turn if the place is discovered; otherwise omit |

Unlock sources (read-only): `questFlags` (array **or** map), `questProgress`, bond stage for Sage `connections[].unlock`, inventory for item gates.

Travel confirm → structured `{ type: "travel", targetId, toLocationId }` → one DM turn → on success, engine writes location + explore spawn. Clock: keep current travel turn costs (`turns: 0 | 1`) via existing clock helpers once H has wired `advanceClock`.

Do not edit `components/game/world-canvas.tsx` in v1 (atlas stays). Explore map is a new component.

### 6.2 Save state — no SQL migration

Keep explore state inside `story_memory` jsonb, same as `clock`, `roomFlags`, `questProgress`:

```ts
story_memory.explore = {
  v: 1,
  locationId: string,
  avatar: { nodeId: string, x: number, y: number, facing: "left" | "right" },
  visitedHotspotIds: string[],
  lastSceneId: string
}
```

Old saves: missing `explore` → defaults (spawn node, empty visited). `parseStoryMemory` currently lives in H/D territory (`lib/game/story-memory.ts`); X-S ships `parseExploreState(raw)` that returns defaults, and X-I / post-H calls it. Do not add a SQL column.

**`027_explore_state` is not required.** Do not add `scripts/027_explore_state.sql` unless a later spec demands a queryable column. If a future stream needs SQL, that name is reserved.

`lib/db/schema.ts` stays untouched.

---

## 7. Day/night crossfade

Reuse the live mapping in `locationPlateVariant`: dawn/morning/afternoon → day; dusk/night → night; Harbor Docks dusk → dusk plate.

Explore plate helper (new file, does not edit `eldoria-plates.ts` until P/H release that path):

```
/images/eldoria/cartoon/locations/location-{slug}-{day|dusk|night}.webp
/images/eldoria/cartoon/locations/location-{slug}-{day|dusk|night}-mobile.webp
```

Fallback order: cartoon mobile → cartoon desktop → current painted `/images/eldoria/locations/location-{slug}-{variant}.webp`.

Crossfade 700ms day↔night (`art-direction.md` §8.11); location change 420ms. Reduced motion ≤160ms. `LocationPlate` already implements a 720ms pair fade — Explore may wrap it or duplicate the two-layer pattern inside `components/explore/` so we do not edit H/P files.

Mobile crop alignment: §10.1f states `-mobile` is a **center** 9:16 crop of the 16:9 plate, upscaled to 720×1280. Hotspot `x` in desktop space maps to mobile:

```
Desktop plate is 1280×720. 9:16 crop of height 720 is width 405, centered: `x0 = (1280-405)/2 = 437.5`. Normalized:

```
mobileX = (desktopX * 1280 - 437.5) / 405
```

Drop or clamp hotspots whose centers fall outside the crop; keep a 44px target if any part remains. Author Harbor hotspots inside the center safe area so mobile does not lose the tide register.

Asset copy (cartoon plates + mobile crops) is stream **X-P**, `$0`, files only. Until X-P lands, Explore falls back to painted plates.

Time source: `readWorldClock(story_memory)`. Explore does not advance the clock on walk.

---

## 8. Stream split

Max ~6 streams. Disjoint file ownership. Small streams are **build-only** (no separate plan run). All branch from / merge into `eldoria-overhaul`.

H must merge before any stream edits H paths. Until then, Explore UI lives on the dev preview route.

### Merge order

```
H (#112) ─────────────────────────────────────────┐
X-S schema/content ─┬─ X-R renderer/avatar        │
                    ├─ X-U radial/overlay         │
                    ├─ X-M map/travel/save        │
                    └─ X-A structured actions ────┤
X-P plates (anytime, files only) ─────────────────┤
                                                  ▼
                                         X-I board integration
                                         (after H + X-S/R/U/M/A)
```

X-S first among Explore streams. X-R, X-U, X-M, X-A can run in parallel after X-S lands (X-A pure lib does not wait on H; X-A2 does). X-P anytime. X-I last.

### X-S — Scene schema + Harbor sidecars (**build-only**)

Owns:

- `lib/game/explore/schema.ts`
- `lib/game/explore/load-scenes.ts`
- `lib/game/explore/plate-space.ts`
- `lib/game/explore/conditions.ts`
- `lib/game/explore/parse-state.ts`
- `content/eldoria/explore/batch-01-harbor.json`
- `tests/game/explore/schema.test.ts`
- `tests/game/explore/conditions.test.ts`
- `tests/game/explore/plate-space.test.ts`
- `tests/content/authored-explore-loader.test.ts`

Must not touch: `lib/content/authored/loader.ts` / `schemas.ts` (passthrough already safe), Sage location batches, H files, `lib/game/locations.ts`.

Depends on: nothing. Start now.

### X-R — DOM renderer, camera, avatar (**plan optional; medium**)

Owns:

- `components/explore/explore-stage.tsx`
- `components/explore/explore-avatar.tsx`
- `components/explore/explore-camera.ts`
- `components/explore/explore-plate.tsx`
- `components/explore/explore.module.css` (**stage/avatar/plate rules only**; X-U owns radial rules in `explore-radial.module.css`)
- `lib/game/explore/path.ts`
- `app/dev/explore/page.tsx` (preview shell; X-U/X-M mount into it via props, not by editing this file after X-R — **or** X-R exports a preview host and later streams only add children through `components/explore/explore-preview.tsx` owned by X-R)
- `tests/game/explore/path.test.ts`
- `tests/game/explore/explore-stage-markup.test.ts`

Must not touch: `CartoonPaperDoll` source (import only), `game-board.tsx`, `globals.css`, `location-plate.tsx`.

Depends on: X-S.

### X-U — Radial menu + overlay + dual-input chrome (**build-only**)

Owns:

- `components/explore/radial-menu.tsx`
- `components/explore/explore-overlay.tsx`
- `components/explore/explore-dock.tsx`
- `components/explore/explore-radial.module.css`
- `tests/game/explore/radial-markup.test.ts`

Must not touch: `roleplay-input.tsx`, satchel/grimoire internals (callback props only), H files.

Depends on: X-S. Can parallel X-R if the preview host is a thin stub; otherwise after X-R.

### X-M — World map + travel rules + save helpers (**build-only**)

Owns:

- `components/explore/explore-map.tsx`
- `components/explore/explore-map.module.css`
- `lib/game/explore/travel.ts`
- `lib/game/explore/unlocks.ts` (dual-read quest flags)
- `tests/game/explore/travel.test.ts`
- `tests/game/explore/unlocks.test.ts`
- `tests/game/explore/parse-state.test.ts`

Must not touch: `world-canvas.tsx`, `lib/game/quests/**`, `lib/game/world-map-log.ts`, `story-memory.ts`.

Depends on: X-S.

### X-A — Structured actions (**plan optional; medium**)

Owns (pure, can land before H):

- `lib/game/explore/actions.ts` (Zod + validate + canonical sentence)
- `lib/game/explore/prompt-block.ts`
- `tests/game/explore/actions.test.ts`

Owns only **after H** is on `eldoria-overhaul` (slice **X-A2**):

- additive parse of `exploreAction` in `lib/security/request-body.ts`
- `app/api/dm/stream/route.ts` (and narrate/route if still used) pass-through
- `sendPlayerAction` / `processPlayerAction` validation hook
- `lib/ai/dm-context.ts` volatile explore block

X-A2 waits on H. If H is still open, merge X-A pure files only.

Must not weaken guest cap or mature gates. Must not edit `lib/ai/mature-*.ts`.

Depends on: X-S. X-A2 depends on H.

### X-P — Cartoon plate copy (**build-only**)

Owns:

- `public/images/eldoria/cartoon/locations/*.webp` (day/night/dusk + `-mobile`)
- `lib/game/explore/plates.ts` (path helper + fallback)
- `tests/game/explore/plates.test.ts`

Must not touch: `app/api/art/**`, `lib/art/eldoria-plates.ts`, `components/art/location-plate.tsx`.

Depends on: Lyra files in the bot store (already present). Can start now.

### X-I — Board integration (**after H**)

Owns, only after H **and** X-S/R/U/M/A are on `eldoria-overhaul`:

- mount Explore on the play surface (`components/game-board.tsx` and/or `world-scene.tsx` — H files, so this stream **is** the post-H editor)
- wire `submitExploreTurn` into the existing `streamTurn` / `handleSendAction` path
- persist `story_memory.explore` on travel / turn
- `tests/game/explore/integration-board.test.ts`

Depends on: H merged, X-S, X-R, X-U, X-M, X-A (X-A2 included), X-P preferred.

This is the only Explore stream allowed to edit H paths, and only after `#112` is merged.

### Ownership matrix (no shared writes)

| Path | Owner |
|---|---|
| `lib/game/explore/schema.ts`, `load-scenes.ts`, `plate-space.ts`, `conditions.ts`, `parse-state.ts` | X-S |
| `content/eldoria/explore/**` | X-S |
| `lib/game/explore/path.ts`, `components/explore/explore-stage.tsx`, `explore-avatar.tsx`, `explore-camera.ts`, `explore-plate.tsx`, `explore.module.css`, `explore-preview.tsx`, `app/dev/explore/page.tsx` | X-R |
| `components/explore/radial-menu.tsx`, `explore-overlay.tsx`, `explore-dock.tsx`, `explore-radial.module.css` | X-U |
| `lib/game/explore/travel.ts`, `unlocks.ts`, `components/explore/explore-map.tsx`, `explore-map.module.css` | X-M |
| `lib/game/explore/actions.ts`, `prompt-block.ts` | X-A |
| `lib/security/request-body.ts`, `app/api/dm/**`, `game-engine-actions.ts`, `dm-context.ts` | H until merged; then X-A2 |
| `public/images/eldoria/cartoon/locations/**`, `lib/game/explore/plates.ts` | X-P |
| `components/game-board.tsx`, `world-scene.tsx` | H until merged; then X-I |
| `app/globals.css`, image routes | H — Explore streams never edit |

---

## 9. Test strategy + local merge gate

Per stream, add the tests listed above. Markup tests follow the repo pattern: read source as text (`tests/game/satchel-markup.test.ts`), because Vitest `include` is `tests/**/*.test.ts`.

| Stream | Must prove |
|---|---|
| X-S | Harbor sidecar validates; unknown location id fails; loader still accepts current Sage batches unchanged; mobile crop maps a center hotspot on-screen and drops a far-edge hotspot; old save `{}` parses to defaults; mature hotspot filtered when `allowMature` is false. |
| X-R | A* pier→under_pier; tap off-graph snaps to nearest node; reduced-motion path is instant; markup has stage + avatar; tap targets in CSS ≥44px. |
| X-U | Radial renders 44px actions; locked copy exact; dismiss controls exist; dock send button ≥44px. |
| X-M | Hidden grove stays hidden without flag; array **and** map `questFlags` unlock; locked travel does not change location; discovered cap still 12 if reused. |
| X-A | Unknown target rejected; missing item rejected; guest path still goes through quota (unit the validator; quota stays in existing tests); canonical sentence has no `[TAG]` after sanitize; free text without structured still accepted. |
| X-P | Every §10.1f filename resolves; fallback to painted plate when cartoon file is absent. |
| X-I | Board source mounts Explore; structured inspect calls the same send path as typed text; disabled while streaming / pending roll. |

**Local merge gate (every Explore PR):**

```
npm run lint
npm run typecheck
npm run coverage    # or npm test if coverage is unchanged
npm run build       # next build
```

Pass means: lint/typecheck/build succeed, and **no new test failures vs `eldoria-overhaul` baseline**. Stream H's own PR notes 38 existing coverage failures on an earlier SHA; re-measure the baseline on current `eldoria-overhaul` before claiming green. Do not "fix" unrelated baseline failures inside an Explore stream.

CI `verify` ignores markdown-only PRs (`paths-ignore: **/*.md`). Implementation PRs must run `verify`.

Manual: 390×844 and 1280×800 — walk, hotspot radial, typed inspect, map travel, locked exit, day/night, guest 4-turn wall, PG-13 (no mature hotspot).

---

## 10. Assumptions (spec absent)

- **A1.** Explore Mode is a dedicated play surface (taller than the 38dvh story band), with narration in a glass sheet. Story-band layout remains the default until the player opens Explore.
- **A2.** v1 ships the 8 Harbor locations only. Rivervale/Llerivalen sidecars wait on plates + L graph.
- **A3.** One plate per location; Sage rooms are hotspot groups, not separate backgrounds.
- **A4.** No walk-cycle art; paper-doll + CSS bob.
- **A5.** Local walk is free; any inspect/talk/take/use/travel/cast/give/wait that should change fiction is one DM turn.
- **A6.** Party/multiplayer Explore is out of scope; solo `max_players === 1` first.
- **A7.** Wren's spec, when it lands, wins on copy, radial verbs, and whether typed movement is local or a DM turn.

---

## 11. Out of scope

- Pixi/WebGL rewrite
- Navmesh authoring tools
- Editing Sage location batch files
- SQL migration `027_explore_state`
- Boss fight arenas (Stream R)
- Changing prices, guest PG-13, or explicit legal gate
- Mounting Explore on `game-board.tsx` before H merges

---

## 12. Open questions

1. Wren `explore-mode-spec.md`: confirm A1–A7, radial verb list, and whether `"I walk to X"` is local pathing or a DM turn.
2. Lyra: Explore HUD layout at 390×844 (stage height, dock, narration sheet), hotspot glow, radial art.
3. Should cartoon plates be copied in X-P before Explore UI, or should X-R ship on painted fallbacks?
4. Dual `questFlags` shapes: unify in a later H/G follow-up, or keep Explore dual-read permanently?
5. After H, does `world-scene.tsx` become the Explore mount, or does the board swap the 38dvh band for `ExploreStage`?
6. Persist avatar on every walk (extra writes) or only on the next DM turn?
7. Rivervale plates: none in §10.1f. Explore stays Harbor-only until Lyra ships them?
8. Guest Explore: confirm local walk does not increment `ai_audit_log` turn counts (this plan says it must not).

When Wren's spec arrives, diff it against this file and amend streams before builders start X-R/X-I.
