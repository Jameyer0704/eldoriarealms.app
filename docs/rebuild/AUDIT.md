# Eldoria Live Production Quality Audit (2026-12-30)

**Target audited:** `https://eldoriarealms.app` — production commit `0bde2514a5d1f28bf01b4537b47ee8a48f7f4d21` (`dpl_3iPHfhfG8MgUmBFB4rrsrFe4Kr3t`).
**Viewports tested:** Desktop (`1280x800`, guest playthrough) and Phone (`390x844`, guest playthrough + Juno's signed-in DPR3 pass).
**Evidence directories:**
- Desktop & guest phone captures: `/workspace/company/eldoria/evidence-2026-12-30/quality-audit/`
- Juno's signed-in phone captures: `/workspace/company/eldoria/evidence-2026-12-30/prod-0bde251/phone/`

---

## Top 12 Ranked Problems (Severity Order)

0. **[P1 — Progression Blocker — FIXED in Wave 1] Main quest soft-locked at `trace-buyer` (4/7) — Chapter 2 & Rivervale unreachable**
   - *Evidence:* `prod-0bde251/rivervale/05-stopped-trace-buyer.png`, `07-final-trace-buyer-still-stuck.png`, `bug-maren-manor-trace-buyer.png`
   - *Cause:* `app/actions/game-engine-actions.ts` only extracted `interactedNpcId` from structured Explore hotspot clicks (`interactedNpcFromExploreTurn`); typed turns and confrontations naming Lord Cael Maren passed `interactedNpcId: undefined` to `settleAuthoredTurnOnSave`, so `trace-buyer` never completed across 5 turns even after reload.
   - *Status:* **Fixed in Quality Wave 1** (`interactedNpcFromNamedPlayerAction` resolves explicitly named living present NPCs on typed turns & dice follow-ups while keeping pronoun-only actions unset).

1. **[P1 — Mobile Blocker — FIXED in Wave 1] NPC DialoguePanel hidden behind story sheet on phone**
   - *Evidence:* `prod-0bde251/phone/03-nerissa-hidden-behind-story.png`, `04-nerissa-story-minimized-clipped.png`
   - *Cause:* `DialoguePanel` used `position: absolute` inside `.worldSlot`, placing it behind `.worldChrome` on `<md`. Minimizing the story left only a narrow clipped column; tapping Talk again appended duplicate turns.
   - *Status:* **Fixed in Quality Wave 1** (`fixed z-[60]` bottom-sheet positioning on mobile, `portraitSrc` wired).

2. **[P1 — Product/Engine — REBUILD PLAN] Four half-merged games fighting for one viewport + muddy `?world=2d` Phaser engine**
   - *Evidence:* `quality-audit/desktop-04-game-start.png`, `desktop-11-world2d-phaser.png`, `desktop-12-world2d-moved.png`
   - *Cause:* Default Explore pastes a washed-out glowing paper-doll sprite onto a dark painted harbor; `?world=2d` stretches a `704x248` Phaser canvas to `1280x451` with flat muddy pixel tiles, a translucent grey mystery box in the center, zero NPCs at spawn, and 5–7s load delay.
   - *Status:* **Core driver of Path 3 in Rebuild Plan**.

3. **[P1 — Mobile UX — REBUILD PLAN] Phone layout overlaps everywhere & `Read` mode is a blank navy screen**
   - *Evidence:* `prod-0bde251/phone/01-harbor-start.png`, `02-read-mode.png`, `quality-audit/phone-02-game-start.png`
   - *Cause:* Story sheet, translucent Approach panel, input composer, bottom nav, and floating `Help` pill all collide on `390x844`; `Read` mode hides the stage without expanding the story sheet, leaving an almost completely blank navy viewport.
   - *Status:* Header HP/gold overlap fixed in Wave 1; full single-shell mobile redesign scoped in Rebuild Plan WS-4.

4. **[P2 — UX / Error Handling — FIXED in Wave 1] Locked Rivervale travel shows narrator-crash retry card & mentions Lantern Bridge**
   - *Evidence:* `quality-audit/desktop-08-map.png`, `components/game-board.tsx:1280`
   - *Cause:* `EXPLORE_REFUSED` passed `restore` to `releaseFailedDraft(restore, false)`, populating `failedAction` and triggering `"The narrator stopped. Your action is ready to retry."`; `loc_lantern_bridge` lock message said `Lantern Bridge` instead of `Rivervale`.
   - *Status:* **Fixed in Quality Wave 1**.

5. **[P2 — Broken Assets / 404s — FIXED in Wave 1] Nerissa Solis portrait 404 & `location-lantern-bridge-night.webp` 404**
   - *Evidence:* `quality-audit/desktop-06-talk-nerissa.png`, `quality-audit/playthrough-log.json`
   - *Cause:* `ExploreBoardMount` did not pass `portraitSrc` to `DialoguePanel` (showing fallback `"N"`); `eldoriaPortraitPath` requested `/images/eldoria/portraits/portrait-nerissa-solis-neutral.webp` instead of `/assets/cartoon/portraits/...`; `eldoriaLocationPlatePath` requested unshipped `location-lantern-bridge-night.webp`.
   - *Status:* **Fixed in Quality Wave 1**.

6. **[P2 — Copy Leak — FIXED in Wave 1] Internal label `"Explore talk"` leaks into optimistic player action**
   - *Evidence:* `components/explore/explore-board-mount.tsx:244`
   - *Status:* **Fixed in Quality Wave 1** (now `"I talk to <Name>."`).

7. **[P2 — Map UI — PARTIAL FIX in Wave 1] Region map renders `<MapLegend />` twice & mobile map labels overlap**
   - *Evidence:* `prod-0bde251/phone/05-map-overlapping-labels-dup-legend.png`, `quality-audit/desktop-08-map.png`
   - *Status:* Duplicate `<MapLegend />` **fixed in Quality Wave 1**; full responsive map label layout scoped in Rebuild Plan WS-6.

8. **[P2 — HUD Clutter — FIXED in Wave 1] Duplicate `Dagger` chips in Quick-Glance strip & phone header HP/gold covered by Explore/Read toggle**
   - *Evidence:* `quality-audit/desktop-04-game-start.png`, `prod-0bde251/phone/01-harbor-start.png`
   - *Status:* **Fixed in Quality Wave 1** (label dedupe in `quick-glance.ts`; HP/gold moved cleanly onto mobile sub-row).

9. **[P2 — State Sync — FIXED in Wave 1] Signed-in in-game turn counter doesn't update after a turn until reload**
   - *Evidence:* `components/game-board.tsx` (`refreshQuota` not called after turn settles)
   - *Status:* **Fixed in Quality Wave 1** (`void refreshQuota()` in `streamTurn` `finally`).

10. **[P2 — Onboarding UX — REBUILD PLAN] `FIRST TIME: Hit Points (HP)` tutorial modal blocks opening prose**
    - *Evidence:* `quality-audit/desktop-04-game-start.png`, `quality-audit/phone-02-game-start.png`
    - *Status:* Scoped in Rebuild Plan WS-3 (move rules tips to optional `?` drawer).

11. **[P2 — Performance — REBUILD PLAN] Slow initial guest game start (~28s to networkidle)**
    - *Evidence:* `quality-audit/playthrough-log.json`
    - *Status:* Scoped in Rebuild Plan WS-1 & WS-5 (decompose `game-engine-actions.ts`, retire Phaser bundle).

12. **[P2 — World Coherence — REBUILD PLAN] 6 Harbor doors including redundant exits, invisible hotspots, and 1 lonely NPC**
    - *Evidence:* `quality-audit/desktop-04-game-start.png`
    - *Status:* Scoped in Rebuild Plan WS-2 & WS-6.

13. **[P2 — State/Narration Desync — REBUILD PLAN] Typed travel narrates arrival without moving player; narrated pickups miss inventory; bead hotspot covered by gangplank; Tide Observatory `"Turn unconfirmed"`; stale journal; floating sprites; sunny Maren Manor during rainstorm; continuity drift**
    - *Evidence:* `prod-0bde251/rivervale/bug-narrated-bead-missing-inventory.png`, `bug-turn-unconfirmed.png`, `bug-nerissa-standing-on-water.png`
    - *Cause:* Narration and authoritative game state are decoupled. Scoped as **Root Cause #0** in Rebuild Plan WS-1 (state-first deterministic resolution before constrained narration).

---

## What Works Well Today (Keep!)
- **Landing page (`/`)** (`quality-audit/desktop-01-landing.png`): Atmospheric painted harbor, crisp Fraunces typography, clear CTA, fast load.
- **Core backend**: Accounts, saves, Mature Mode + safeguards, `GUEST_TURN_CAP`, and authored cast/lore JSON are solid.
- **Art direction potential**: The painted location plates and cartoon cast portraits look great when they aren't fighting pixel tiles or paper-doll sprites.
