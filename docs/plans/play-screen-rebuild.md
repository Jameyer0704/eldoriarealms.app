# Play screen rebuild — Batch 1

**Branch:** `ui/play-screen-rebuild-b1` → `eldoria-overhaul`  
**Scope:** UI/UX only — play shell around the world viewport (`components/game/*`, `game-board.tsx`). **Do not** redesign Explore board, hotspots, or radial internals; another agent owns `lib/world2d/**` and `WorldView2D`. No engine, actions, or schema changes.

## Current pain points (code review)

1. **Chrome overload on mobile** — HP, menu, title bar, optional recap/save banners, roll banner, combat band, living scene, and composer options compete vertically before the narration log gets stable height.
2. **Hidden tools** — Character, quests, map, and dice live behind a hamburger or a collapsed “Approach & kit” tray; discoverability is poor for new players.
3. **Two mobile surfaces** — A 75dvh drawer (six cramped tabs) plus a separate 80dvh tool sheet for map/dice/spells doubles patterns and focus management.
4. **Turn state easy to miss** — Multiplayer “your turn” is a small strip above the composer; roll-required UI is another banner higher on the page; DM streaming loading is only inside the log.
5. **World not primary** — Explore is embedded in a scroll column; the upcoming top-down open world needs full-bleed stage with narration as an overlay.
6. **Composer tray** — Options, approach pills, and quick glance expand inline and push the primary send action off-screen on short viewports.

## Target layout (iOS-first 390×844, world-forward)

```
┌─────────────────────────────┐
│ Compact header (over world) │
├─────────────────────────────┤
│ WORLD SLOT (flex-1, bleed)  │  ← Explore today; WorldView2D later
│                             │
├─────────────────────────────┤
│ Narration sheet (peek/expand)│
├─────────────────────────────┤
│ Turn affordance + roll strip │
├─────────────────────────────┤
│ Composer + primary Send     │
├─────────────────────────────┤
│ Bottom dock (Hero·Quests…)  │  md:hidden
└─────────────────────────────┘
```

**Non-map play** (opening page, combat, harbor without canvas): classic column — scene band + log + composer (unchanged behavior).

**Desktop (≥768px):** Same column order; left `GameSidebar` and right tool aside unchanged in behavior; bottom dock hidden.

**Design constraints:** 44px min tap targets, existing tokens/fonts/art only, one primary action (Send), safe-area padding, no new assets.

## Component map

| Responsibility | Component | Notes |
|----------------|-----------|--------|
| World slot | `play-world-stage.tsx` | `world` / `worldView` props; no explore internals |
| Narration over world | `play-narration-sheet.tsx` | Peek + expand; replaces story-leaf grid |
| Shell grid + safe areas | `board-play-layout.tsx`, `play.module.css` | World shell, composer dock |
| Header | `game-header.tsx` | Slimmer row; mobile menu → bottom dock |
| Bottom navigation | `play-bottom-dock.tsx` | Opens drawer tab or tool sheet |
| Turn / roll / DM status | `play-turn-affordance.tsx` | Single strip above composer |
| Inline alerts | `play-alert-rail.tsx` | Stacks status rows without z-index fights |
| Composer block | `play-composer-section.tsx` | Tray, roll banner, input, send (presentational) |
| Side panels | `mobile-drawer-content.tsx`, `game-sidebar.tsx`, `board-tool-panels.tsx` | Five drawer tabs; map/dice via dock |
| World renderer | `ExploreBoardMount`, `WorldCanvas` | Passed as children only — no UI edits inside |
| Orchestration | `game-board.tsx` | Wiring only — no logic changes |

## Batch 1 vs deferred

**In batch 1:** World stage slot, narration sheet, shell dock/nav, turn affordance, alert rail, header/composer presentation, drawer tabs, tests, screenshots.

**Deferred (other agents):** Phaser `WorldView2D`, tile maps, movement; character creator UI.

**Deferred:** Narrator/harbor (`Tideglass`), waiting room, character creator, billing modals redesign, storybook/reader modals, combat panel visual refresh, desktop sidebar information architecture, animation polish beyond reduced-motion defaults.

## Risks

- **Markup tests** (`play-chrome-markup`, `menu-hydration`) need updates where chrome moved to the dock.
- **World shell** changes layout only around explore; explore e2e should still target same mount node (`play-world-slot`).
- **Sheet + drawer** both remain (unified chrome, not unified component) — full merge is batch 2.

## References folded in

- Juno `live-audit-2312/report.md`, Lyra `redesign.md`, Wren `flow.md` — not present in repo or bot store at planning time; plan follows owner brief and `eldoria-overhaul-research.md` themes.