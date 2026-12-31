# Eldoria — Full Teardown & Rebuild Plan (2026-12-30)

**Baseline audited:** Production commit `0bde2514a5d1f28bf01b4537b47ee8a48f7f4d21` (`dpl_3iPHfhfG8MgUmBFB4rrsrFe4Kr3t`, live on `https://eldoriarealms.app`), tested live on desktop (`1280x800`) and phone (`390x844`, guest + Juno's signed-in pass).

---

## Top-Line Verdict: Choose **Path 3** — Redesign Around Eldoria's Real Strength (AI-Narrated Romantic Fantasy RPG + Cohesive Illustrated Scene Stage)

**Do not rebuild a 2D pixel tilemap engine (Path 1), and do not keep patching the current 4-headed UI/engine mashup (Path 2).**

Eldoria feels "turbo shit" not because Phaser 3 lacks features, but because **four half-merged games are fighting inside one viewport** on top of two unmaintainable monoliths (`components/game-board.tsx` at **3,196 LOC** and `app/actions/game-engine-actions.ts` at **3,559 LOC**):
1. A genuinely strong **AI-narrated romantic fantasy RPG** (warm painted harbor aesthetic, strong Fraunces typography, compelling opening landing page, rich NPC/quest/lore JSON, Mature Mode with safeguards, working accounts/saves/guest cap).
2. A **DOM-over-photo "Explore" board** (`ExploreStage`, 35 files in `components/explore/`) with a washed-out glowing paper-doll sprite pasted over a dark painted backdrop, 6 doors including duplicates, invisible hotspots, and 1 lonely NPC.
3. A **hidden Phaser 3 pixel-tilemap game** (`?world=2d`, **155 files** in `lib/world2d/` + **2,259 LOC** in `world-view-2d-inner.tsx`) that renders a blurry `704x248` canvas stretched to `1280x451` with muddy flat tiles, a translucent grey mystery box in the center, zero NPCs at spawn, and a 5–7 second load delay — completely clashing with the painted romantasy art direction.
4. A **legacy text-RPG HUD + tutorial modal + Approach pills + Quick-glance strip + Travel guide + Map** that buries the actual story prose and choices under 40% (desktop) to 60% (phone) of overlapping chrome.

**Path 3** retires the muddy Phaser pixel-tilemap fork, replaces the awkward paper-doll DOM stage with a **cohesive, zero-jank illustrated 2.5D Scene Stage** (layered painted location plates with subtle ambient motion, expressive character portraits that step forward when speaking, clean clickable scene hotspots & exits, and an uncluttered Story + Choice surface), and decomposes the two 3,000+ LOC monoliths into clean, testable modules.

---


### Root Cause #0 (Architectural): Narration and Authoritative Game State Are Out of Sync
Juno's signed-in Rivervale playthrough (`evidence-2026-12-30/prod-0bde251/rivervale/`) exposed the deepest structural flaw in the current engine: **the AI narrator freely invents world changes (arriving at a location, picking up the salt-glass bead, advancing a conversation with Lord Cael, describing a rainstorm) while authoritative game state ignores them**, and conversely **authoritative quest/travel state refuses to advance unless a rigid UI payload was sent**:
- **P1 Main Quest Soft-Lock (`trace-buyer`, 4/7):** Talking to and confronting Lord Cael in Maren Manor across 5 turns never advanced `trace-buyer`, making Chapter 2 and Rivervale unreachable through play because typed player actions did not pass `interactedNpcId` into `settleAuthoredTurnOnSave` (fixed in Wave 1).
- **Typed travel narrates arrival without moving the player** (player stays in the old location in DB state).
- **Narrated pickups don't reach inventory**, while the Explore bead hotspot is covered by the gangplank.
- **Map travel to Tide Observatory showed `"Turn unconfirmed"` and lost the narration.**
- **Journal's next move goes stale**, **Maren Manor renders sunny during a narrated rainstorm**, **sprites float** (e.g. Nerissa standing on water), and **narrative continuity drifts**.

**Rebuild Rule (Non-Negotiable):** *Authoritative state MUST drive narration — never the other way around.* Every turn executes in a strict two-phase pipeline:
1. **Phase A — Authoritative State Resolution (deterministic, server-side):** Resolve movement, travel locks, NPC target, item grants/removals, dice rolls, combat math, weather/time-of-day, and quest step transitions *first*, returning an immutable `TurnStateDelta`.
2. **Phase B — Constrained Narration (streaming LLM):** The narrator receives the already-committed `TurnStateDelta` (exact location, weather, present NPCs, items gained, quest step completed) and *describes what actually happened*, never inventing unpersisted travel, pickups, or quest progress.

---

## 1. Honest Teardown Across Every Dimension (Root Causes, Not Symptoms)

| Dimension | Current Grade | Root Cause (What's Actually Broken) |
|---|---|---|
| **Movement & Controls** | **F** | Default Explore mode uses invisible click zones + WASD stepping a floating glowing paper-doll over a static photo with no collision feel or animation weight. `?world=2d` Phaser mode boots in 5–7s with floaty grid-step movement over flat tiles and zero harbor landmarks. |
| **Rendering, Camera, Art & Animation** | **D-** | Severe art-direction split: painted lantern-lit romantasy backgrounds vs. flat paper-doll sprites vs. muddy stretched `704x248` pixel tiles vs. flat SVG map icons. Missing portrait/location assets caused live 404s (`portrait-nerissa-solis-neutral.webp`, `location-lantern-bridge-night.webp`). |
| **Map & World Structure** | **D** | Too many redundant navigation surfaces (6 doors in Harbor Docks including both `Lantern Bridge` and `Rivervale`, plus `TravelGuide`, plus `RegionMapView` with duplicate legend and overlapping labels on phone). Locked Chapter 2 travel previously threw a narrator-crash retry card. |
| **Core Loop & Goals** | **C-** | Opening flow drops players straight into a wall of UI chrome + a `FIRST TIME: Hit Points (HP)` modal covering the opening narrative instead of an immediate, legible story hook and 2–3 crisp interactive choices. |
| **Narrator / AI Loop** | **C** | Opening prose and character voice (Nerissa, Orren) are genuinely promising, but: (a) guest game start took ~28s until idle, (b) internal labels (`"Explore talk"`) leaked into optimistic turns, (c) input stayed cluttered and choices were pushed below the fold by Approach + Quick-glance bars. |
| **Combat** | **D+** | Combat mechanics exist in `lib/game/` (328 files!) and `CombatBar`, but combat is disconnected from the visual stage (no telegraphing, hit feedback, or unified turn presentation) and obscured by the same bottom-sheet crowding. |
| **UI / UX — Desktop & Phone** | **F (Phone) / D (Desktop)** | **Desktop:** Bottom ~40% eaten by Approach + Quick-glance (with duplicate `Dagger` chips) + composer + dock; `Help` pill floats over story text. **Phone (390x844):** Structurally broken CSS stacking — `DialoguePanel` used `position: absolute` inside `.worldSlot` *behind* the `.worldChrome` story sheet (completely hidden when Nerissa opens; narrow clipped column when story minimized); header HP/gold collided with Explore/Read toggle; composer overlapped story and clipped on bottom nav; translucent Approach panel sat over story prose; `Read` mode rendered a blank navy screen; `Help` covered the header. |
| **Loading & Performance** | **D** | Heavy client bundle shipping Phaser 3 + 155 `world2d` modules + 3,196-LOC `GameBoard` even when Phaser isn't active. First guest play took ~28s to settle. |
| **Code Architecture** | **F** | `components/game-board.tsx` (**3,196 LOC**) holds state, streaming, drafts, modals, layout, keyboard shortcuts, and 3 rendering modes. `app/actions/game-engine-actions.ts` (**3,559 LOC**) mixes auth, DB writes, AI prompt assembly, combat, travel, and state transitions. `lib/game/` has **328 files** and `lib/world2d/` has **155 files**, making every small change high-risk and causing constant regressions. |

---

## 2. Comparison of the Three Paths

*(Informed by `engine-comparison-2026-12-26.md`: note that at `8a4a250` Phaser coupling was small, but by `0bde251` `lib/world2d/` bloated to 155 files and `world-view-2d-inner.tsx` grew to 2,259 LOC.)*

### Option 1: Rebuild the Engine Layer (Fresh Phaser 4 / PixiJS or Three.js/R3F World)
- **What it buys:** A real spatial 2D/2.5D game engine with smooth camera, particles, lighting, and proper tilemaps/meshes.
- **Why it's the wrong choice right now:** Even with a brand-new PixiJS or Three.js/R3F engine, a spatial RPG lives or dies by **authored art assets, animated sprite sheets/3D models, level design, collision geometry, and spatial gameplay loops**. We do not have 20+ bespoke animated tilesets or 3D environments, and building a generic 3D/tilemap shell without bespoke assets just recreates the exact "empty muddy box" problem in a newer renderer. It also takes the longest (**3–5 weeks** with parallel agents) before the game actually feels fun.

### Option 2: Rewrite Targeted Systems in Place
- **What it buys:** Fast patches to `GameBoard`, `ExploreStage`, and `world2d` without changing product direction.
- **Why it's the wrong choice:** We have already been running Option 2 for two weeks. Every wave fixes 5 P2s and introduces 3 layout/state regressions because the underlying product tries to be 4 games in one viewport and all logic is tangled inside 3,196-LOC + 3,559-LOC god files. Patching a broken premise will never make Eldoria feel great.

### Option 3 (RECOMMENDED): Redesign Around Eldoria's Real Strength — AI-Narrated Romantic Fantasy RPG + Cohesive Illustrated Scene Stage
- **What it is:** Think *Citizen Sleeper / Disco Elysium / Baldurs Gate dialogue + visual-novel staging* meets AI-powered D&D romantasy:
  - **One unified viewport** on desktop (60/40 split: atmospheric illustrated Scene Stage on left with layered painted location art, subtle ambient lantern/water parallax, expressive character portraits that animate in when speaking, and 3–5 clean clickable scene hotspots/exits; crisp, spacious Story + Choices + Composer on right).
  - **One unified mobile layout** on phone (clean single-row header, collapsible 32% top Scene Stage banner, unobstructed scrollable Story feed, crisp 2–3 Choice buttons + sleek single-line input pinned cleanly above a minimal bottom bar — zero overlapping sheets, zero blank Read mode, zero hidden NPC modals).
  - **Retire `?world=2d` Phaser pixel-tilemap** (delete/archive `phaser` runtime dependency and `lib/world2d/` from the active game bundle — cutting ~1.2 MB JS and 155 dead files).
  - **Zero-jank core loop:** First turn loads in <3s with an immediate atmospheric opening scene, 3 evocative clickable choices (no tutorial modal blocking the prose), streaming narration with live portrait reactions, and clean travel via a single uncluttered Map drawer.
- **Why it wins:** Matches 100% of Eldoria's actual assets (gorgeous painted location plates + expressive cast portraits), plays directly to the AI narrator's strengths (romance, intrigue, choice consequences, Mature Mode), delivers an AAA-feeling indie RPG aesthetic on both desktop and phone, and ships **3x faster** than a 3D/tilemap rebuild.
- **Realistic estimate:** **5–7 days** with 4–6 parallel cloud agents across non-overlapping file scopes (vs. 3–5 weeks for Option 1).

---

## 3. What Stays Untouched (Non-Negotiable Preservation List)

- **Accounts, Auth & Saves:** Supabase auth, session persistence, character creation, save/load, and all existing DB tables (zero breaking SQL/schema migrations).
- **Mature Mode + Safeguards:** Keep Mature Mode completely intact, enabled, and all age-gate / safety / content safeguards untouched; main game remains PG-13.
- **Guest Turn Cap:** `GUEST_TURN_CAP` and quota enforcement remain unchanged.
- **Content JSON & Art Assets:** All authored locations, NPCs, quests, lore, painted location plates (`/images/eldoria/locations/`), and portraits (`/images/eldoria/portraits/`, `/assets/cartoon/portraits/`) are preserved and showcased front-and-center.
- **Marketing / SEO Routes:** `/` (landing page is already strong), `/play/solo-rpg`, `/adventures`, `/bestiary`, `/login`, `/api/health`.

---

## 4. Phased, Parallelizable Rebuild Plan (Non-Overlapping File Scopes for Cloud-Agent Swarming)

### Phase 0 (Done Tonight — Quality Wave 1 Hotfix)
Shipped immediate P1/P2 fixes on `local/quality-wave-1` (mobile `DialoguePanel` visibility, Nerissa & Lantern Bridge 404s, Rivervale refusal UX, duplicate `MapLegend` / `Dagger`, mobile header HP/gold collision, in-game quota sync).

### Phase 1 — Architecture & Shell Reset (Days 1–2, **4 Parallel Cloud Agents**)

| Workstream | Owner / Agent | Strict Non-Overlapping File Scope | Deliverable |
|---|---|---|---|
| **WS-1: Server Engine Decomposition** | Agent A | `app/actions/game-engine-actions.ts`, `lib/game/turn/*` (new) | Split 3,559-LOC monolith into 4 focused modules: `turn-auth.ts`, `turn-travel.ts`, `turn-combat.ts`, `turn-narrator.ts`. Cut guest/start latency from ~28s to <3s by removing redundant serial queries and streaming opening prose immediately. |
| **WS-2: Illustrated 2.5D Scene Stage** | Agent B | `components/stage/*` (new), `lib/art/*` | Build the new unified `SceneStage` component: layered painted location plates, subtle CSS/WebGL lantern glow & water shimmer, expressive NPC portrait stage (speaker slides in with mood transitions), and 3–5 clean clickable scene hotspots/exits. Remove paper-doll player sprite. |
| **WS-3: Unified Story, Choices & Composer UI** | Agent C | `components/story/*` (new), `components/composer/*` (new) | Build clean Story Feed (Fraunces + generous leading, inline dice rolls, inline NPC portrait badges), prominent 3-choice action cards, sleek single-row composer (no Approach pill clutter, no Quick-glance wall, no auto-blocking tutorial modal — move rules tips to an optional `?` drawer). |
| **WS-4: Responsive Desktop + Mobile Shell** | Agent D | `components/shell/*` (new), `components/game/play.module.css` | Single CSS Grid layout: Desktop 55/45 split (Stage left, Story+Composer right, slide-over Map/Inventory/Character drawer). Mobile (`390x844`): single-row header (Hero + Place + HP/Gold + Drawer icon), collapsible 30% top Stage banner, unobstructed Story feed, pinned bottom Composer, and full-height z-indexed overlays (zero overlap, zero blank Read mode). |

### Phase 2 — Cutover, Combat & Map Polish (Days 3–4, **3 Parallel Cloud Agents**)

| Workstream | Owner / Agent | Strict Non-Overlapping File Scope | Deliverable |
|---|---|---|---|
| **WS-5: GameBoard Cutover & Phaser Retirement** | Agent E | `components/game-board.tsx`, `app/game/[id]/*`, `package.json` | Replace the 3,196-LOC `GameBoard` with a thin ~250-LOC orchestrator wiring WS-1..WS-4. Remove `?world=2d` Phaser runtime and archive `lib/world2d/` + `components/world2d/` (keeps bundle lean & fast). |
| **WS-6: Unified Map & Travel Experience** | Agent F | `components/explore/map/*`, `lib/game/explore/*` | Single clean illustrated Map drawer (Harbor Docks → Salt Market → Tavern → Archive → Manor → Rivervale locked badge) with zero label overlap on 390px, single legend, instant client-side lock feedback, and 1-tap travel. |
| **WS-7: Tactile Turn-Based Combat Strip** | Agent G | `components/combat/*` (new), `lib/game/combat/*` | Compact, high-clarity Combat Mode inside the Stage + Story flow: enemy portrait + HP bar on Stage, clear Attack / Spell / Defend / Flee cards, animated d20 roll pill, and crisp damage/heal feedback. |

### Phase 3 — Live QA, Performance & Launch Gate (Day 5, **2 Parallel Agents**)
- **WS-8 (QA & E2E):** Automated Playwright playthrough across desktop (`1280x800`) and phone (`390x844`, guest + signed-in) verifying: <3s initial load, 0 console errors, 0 404s, zero overlapping elements, NPC talk + portrait + travel + combat + Mature Mode toggle + guest turn cap.
- **WS-9 (Narrator & Pacing Tune):** Prompt & choice-card tuning so every turn returns punchy 2–3 paragraph prose, 3 distinct romantic/adventure/tactical choices, and snappy streaming TTFT (<1.5s).

---

## 5. Success Criteria (How We Know It's No Longer "Turbo Shit")

1. **First impression (<3 seconds):** Player lands in Harbor Docks with atmospheric painted art, Nerissa's expressive portrait, crisp prose, and 3 irresistible choices — zero tutorial modals blocking the screen.
2. **Phone-native polish:** At `390x844`, every element has breathing room, zero overlap, NPC dialogue is front-and-center, and typing/tapping feels like a native app.
3. **Art cohesion:** 100% painted romantasy aesthetic end-to-end — no muddy pixel tilemaps, no glowing paper-doll sprites, zero broken images.
4. **Maintainable codebase:** `GameBoard` <300 LOC, server actions split cleanly, Phaser & 155 `world2d` files retired, <40% JS bundle reduction.
