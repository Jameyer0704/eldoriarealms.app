# Home Page Visual & UX Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put a hero name, a 3-pill difficulty selector, and a bold **Play Free** button on Screen 1 at 390×844 and 1280×800, replace the cookie overlay with a short opaque bar, and widen the lobby from a 512px phone strip into a `max-w-5xl` storefront.

**Architecture:** One client layout pass. `app/page.tsx` keeps loading campaigns, legal status, recap, and the daily chronicle. `GameLobby` reorders the sections it already mounts. `CampaignLibrary` renders nothing when it has zero cards. `DifficultyPicker` gains a `pills` variant for the lobby and keeps the tall cards in settings. `ScenarioGallery` becomes a responsive card grid. The cookie banner keeps its accept / decline / manage behavior and only changes chrome. No new route, no new API, no new model call, no new dependency, no SQL.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind, Vitest node environment (`tests/**/*.test.ts` source-read markup tests). Homepage files were read at `ab837b3` (`Wave 23 plan`). Current `main` is `8f7d24b` (signup OAuth only). That commit does not touch the homepage. Branch from current `main`.

## Global Constraints

- Planning baseline is `main` `ab837b3`. Implement on a branch off that commit. Do not edit this plan file during the build pass.
- Strictly PG-13 on `/`. Public copy must not contain `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, including comments. `pnpm test tests/lib/copy-lint.test.ts` must pass. Do not add `components/character-creator.tsx` or `components/game-board.tsx` to `PUBLIC_MARKETING_SURFACES`.
- Zero SQL files. Zero paid APIs. Zero extra LLM calls. Do not call `generateText`, `streamGameStoryOpening`, or `initializeGameStory` from the lobby.
- iPhone Safari: every new or restyled control is at least 44px tall (`min-h-11` or `min-h-[44px]`). Text inputs stay `text-base` and also `md:text-base`, because `components/ui/input.tsx` appends `md:text-sm` and utility classes beat the `input { font-size: max(16px, 1rem) }` rule in `app/globals.css`. No horizontal overflow from 375px through 430px. Page root stays `overflow-x-hidden`. A horizontal genre scroller may stay `overflow-x-auto` with `min-w-0 max-w-full`.
- Match the repo Prettier style when pasting the snippets below: no semicolons, double quotes, trailing commas, `printWidth` 100 (`.prettierrc`). ESLint warns on unused vars. Do not leave `COACH_REPLAY_EVENT` imported in the lobby if the button no longer dispatches it.
- Do not set `maximumScale` or `userScalable: false`.
- Preserve every existing lobby action: solo start, scenario start, chronicle start, custom world, join by code, create-and-invite, resume / rename / archive / delete, sample-turn selection, legal re-accept, iOS install prompt, content advisory, streak recap. Update markup tests only where this plan names the new assertion.
- `components/ui/button.tsx` sets `h-9` / `h-8` and `whitespace-nowrap`. A `min-h-[44px]` class wins over a smaller fixed height. Do not restyle the shared button variants.
- Do not change `.reveal` or `.corners` in `app/globals.css`. Auth, pricing, and admin still use them. The homepage stops using them.
- Verification for the build pass: `pnpm typecheck && pnpm test && pnpm build`.

## Locked decisions

1. **Screen 1 order is hero, then the start card, then everything else.** `ContinueAdventureCard`, `CampaignLibrary`, `StreakRecapCard`, the iOS prompt, the content advisory, and the coach card all render after the start card. A returning library must not push Play Free to ~3136px again.
2. **New visitors do not see My Adventures.** `initialCampaigns.length === 0` skips `<CampaignLibrary>` in the lobby. Inside `CampaignLibrary`, `variant === "lobby" && cards.length === 0` returns `null`, so deleting the last adventure on the homepage removes the box. Completed, active, and archived cards all count (`initialCampaigns.length >= 1`). Do not return null for `variant="library"`. `/adventures` (`app/adventures/adventures-client.tsx`) must still mount the toolbar and the existing empty sentence when that page has zero cards. The `My Adventures` control is already a `Link` to `/adventures`. Leave that link. Do not turn it back into a plain `h2`.
3. **The lobby coach is opt-in.** Do not mount `<Onboarding>` on first paint. "How this works" lives below the scenarios. It clears `eldoria_coach_v1_lobby` and then mounts `<Onboarding>` with a new `key`, so `CoachMark` shows after the listener exists. Do not change `lib/game/coach-marks.ts` or the in-game play coach.
4. **Worlds links to `/worlds`.** `app/worlds/page.tsx` exists on this baseline. The desktop nav label is `Worlds` and the href is `/worlds`. Pricing links to `/pricing`. Both links are `hidden md:flex`. Do not add a route. `SiteFooter` already links to `/world`, `/worlds`, and `/pricing`. Do not edit the footer.
5. **Cookie buttons are one row. The bar is two lines only under `sm`.** At 375px a full legal sentence and three 44px buttons cannot share a single line. Below `sm`: one truncated sentence, then `Accept` `Decline` `Manage` in one `flex-nowrap` row. From `sm` up: sentence and buttons on one row. The content row is `max-h-[84px]`. `pb-[env(safe-area-inset-bottom)]` lives on the outer bar, outside that cap, so a ~34px home indicator cannot clip the buttons. The bar is opaque `bg-background`, not `panel-ornate`.
6. **Button words are `Accept`, `Decline`, and `Manage`.** `Accept` still runs today's `onAccept` (analytics on, unless Global Privacy Control is set, in which case analytics stay off and the preferences dialog opens). `Decline` still runs today's `onReject` (`analytics: false`). `Manage` still opens `CookiePreferencesDialog`. Hide rules stay: stored prefs, or pathname `/game` or `/game/*`.
7. **One primary ember button.** The lobby CTA label is `Play Free` (capital F) and keeps `btn-ember`. Scenario card buttons stay the quiet gold outline and the exact label `Play this scenario`. Chronicle button text stays `Play Today's Chronicle`.
8. **Difficulty pills are lobby-only.** `variant="pills"` is a 44px, 3-column row plus one line of the selected help string. Default `variant="cards"` stays the current 3-column cards so `components/hud/settings-panel.tsx` does not change.
9. **Scenario cards get shorter, not dumber.** Keep genre filter chips, selection, `onPlay`, `onClearSelection`, and "no images". Each card shows title, one genre pill, `tagline` clamped to 2 lines, one truncated location line, and the play button. Companion, tone, and suggested hero leave the card face.
10. **Do not reformat the chronicle `createGameWithEmptyPlayer` call.** `tests/game/daily-chronicle-markup.test.ts` matches argument order `view.title, true, false, difficulty, undefined, chronicleSeed(view)`. `selectPreviewScenario` must stay above `startSolo` and must not call `startSolo` or `createGameWithEmptyPlayer`.
11. **Show `LobbyPricingTeaser` at every width.** Delete the `hidden sm:block` wrapper and the separate mobile "See plans" link. Neither wrapper uses `reveal`.
12. **Hero art contract stays.** `CachedArtImage` keeps `priority`, `sizes="100vw"`, `assetKey="landing.hero"`, `version="2"`, `alt="Eldoria — fantasy realm"`, and `fallbackSrc="/images/hero-banner.png"`.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `components/legal/cookie-banner.tsx` | Modify | Opaque ≤84px bar. Same persist rules. |
| `components/game/difficulty-picker.tsx` | Modify | Add `variant="pills"`. Default remains cards. |
| `components/game/scenario-gallery.tsx` | Modify | `md:grid-cols-2` / `lg:grid-cols-3` storefront cards. |
| `components/game/campaign-library.tsx` | Modify | Lobby variant renders nothing when it has zero cards. Library variant (`/adventures`) keeps its empty sentence and toolbar. |
| `components/auth/account-menu.tsx` | Modify | 44px opaque Log in / account control. Same destinations. |
| `components/game-lobby.tsx` | Modify | Hero, start card, section order, `max-w-5xl`. |
| `components/home-page-client.tsx` | Modify | Loading skeleton matches the wide start card. |
| `components/content-warning.tsx` | Modify | Remove `reveal` so the advisory cannot stick at `opacity: 0`. |
| `components/pwa/ios-install-prompt.tsx` | Modify | Remove `reveal reveal-4`. |
| `tests/legal/cookie-banner-markup.test.ts` | Create | Bar shape and preserved handlers. |
| `tests/game/difficulty-picker-markup.test.ts` | Create | Pills variant exists; cards variant still has the help strings. |
| `tests/marketing/homepage-lobby-markup.test.ts` | Create | Screen 1 order, width, nav, no coach on first paint, no `.reveal`. |
| `app/page.tsx` | Do not edit | Server props stay. |
| `app/globals.css` | Do not edit | `.reveal` and `.corners` stay for other pages. |
| `lib/game/coach-marks.ts` | Do not edit | Lobby copy still says "play free". |
| `components/marketing/lobby-pricing-teaser.tsx` | Do not edit | Already a centered teaser. The lobby stops hiding it. |
| `components/marketing/sample-turn-preview.tsx` | Do not edit | Kicker and CTA strings are test-locked. |
| `components/game/daily-chronicle-card.tsx` | Do not edit | `Daily Chronicle`, `min-h-12`, `Play Today's Chronicle` are test-locked. |
| `components/legal/site-footer.tsx` | Do not edit | Already `min-h-11` links and no `.reveal`. |

## Viewport budget

iPhone 390×844, hero `h-[26dvh] min-h-[156px] max-h-[200px]` is about 219px. The nav is absolute inside the hero, so it adds 0 flow height. The tagline sits in that hero. The start card under it is about 210px (label, 44px input, 44px pills, 48px Play Free, one subcopy line). The CTA ends near 430px. The cookie bar occupies the bottom ~84px plus the home-indicator inset. Play Free stays on Screen 1.

Desktop 1280×800, hero `md:h-[30dvh] md:max-h-[260px]` is about 240px. The `max-w-xl` start card still ends above 800px. Scenario cards use 3 columns, so six hooks are two rows instead of a 1,734px stack. Preview and chronicle sit side by side from `md` up.

---

### Task 1: Slim cookie bar

**Files:**
- Modify: `components/legal/cookie-banner.tsx` (the JSX under `return`, lines 56–89)
- Create: `tests/legal/cookie-banner-markup.test.ts`
- Do not change: `lib/legal/cookie-prefs.ts`, `components/legal/cookie-preferences-dialog.tsx`, `components/legal/cookie-preferences-button.tsx`

**Interfaces:**
- Consumes: `readCookiePrefsFromDocument`, `writeStoredCookiePrefs`, `CookiePreferencesDialog`, events `eldoria-cookie-prefs` and `eldoria-open-cookie-prefs`
- Produces: the same `persist` / `onAccept` / `onReject` behavior with labels `Accept`, `Decline`, `Manage`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/legal/cookie-banner.tsx", "utf8")

describe("cookie banner markup", () => {
  it("is a short opaque bar with one row of choices", () => {
    expect(src).toMatch(/aria-label="Cookie consent"/)
    expect(src).toMatch(/Accept/)
    expect(src).toMatch(/Decline/)
    expect(src).toMatch(/Manage/)
    expect(src).toMatch(/min-h-\[44px\]/)
    expect(src).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(src).toMatch(/max-h-\[84px\]/)
    expect(src).toMatch(/bg-background/)
    expect(src).toMatch(/flex-nowrap/)
    expect(src).toMatch(/onAccept/)
    expect(src).toMatch(/onReject/)
    expect(src).toMatch(/pathname === "\/game" \|\| pathname\.startsWith\("\/game\/"\)/)
    expect(src).not.toMatch(/panel-ornate/)
    expect(src).not.toMatch(/flex-col sm:flex-row/)
    expect(src).not.toMatch(/Accept analytics|Reject analytics/)
    expect(src).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/legal/cookie-banner-markup.test.ts`
Expected: FAIL because the banner still says `Accept analytics` and uses `panel-ornate`.

- [ ] **Step 3: Replace the banner chrome**

Keep `globalPrivacyControlEnabled`, `refresh`, `persist`, `onAccept`, and `onReject` exactly as they are. Replace the returned tree with this:

```tsx
return (
  <>
    {!hideBar ? (
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/30 bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_28px_-18px_oklch(0_0_0/0.85)]"
        role="region"
        aria-label="Cookie consent"
      >
        <div className="mx-auto flex max-h-[84px] max-w-5xl flex-col justify-center gap-1 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="min-w-0 truncate text-xs leading-tight text-foreground/90 sm:text-sm">
            Eldoria uses essential cookies to keep you signed in. Analytics stay off unless you allow them.
          </p>
          <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
            <button
              type="button"
              className="min-h-[44px] flex-1 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground sm:flex-none"
              onClick={onAccept}
            >
              Accept
            </button>
            <button
              type="button"
              className="min-h-[44px] flex-1 rounded-md border border-primary/30 px-3 text-sm sm:flex-none"
              onClick={onReject}
            >
              Decline
            </button>
            <button
              type="button"
              className="min-h-[44px] flex-1 rounded-md border border-primary/30 px-3 text-sm sm:flex-none"
              onClick={() => setDialogOpen(true)}
            >
              Manage
            </button>
          </div>
        </div>
      </div>
    ) : null}
    <CookiePreferencesDialog open={dialogOpen} onOpenChange={setDialogOpen} />
  </>
)
```

`max-h-[84px]` caps the content row only. Safe-area padding is on the outer fixed bar, outside that cap. Do not use `Button` from `components/ui/button.tsx` here. Do not add a backdrop blur. Keep the existing `hideBar` expression verbatim: `pathname === "/game" || pathname.startsWith("/game/") || hasStoredPref`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/legal/cookie-banner-markup.test.ts tests/lib/copy-lint.test.ts tests/legal/cookie-prefs.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/legal/cookie-banner.tsx tests/legal/cookie-banner-markup.test.ts
git commit -m "fix: slim the homepage cookie bar"
```

---

### Task 2: Compact difficulty pills

**Files:**
- Modify: `components/game/difficulty-picker.tsx`
- Create: `tests/game/difficulty-picker-markup.test.ts`
- Do not change: `components/hud/settings-panel.tsx` (it omits `variant`, so it stays on cards)

**Interfaces:**
- Consumes: `DifficultyMode` from `@/lib/game/difficulty`
- Produces: `DifficultyPicker({ value, onChange, name?, variant?: "cards" | "pills" })`. Default `variant` is `"cards"`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/game/difficulty-picker.tsx", "utf8")

describe("difficulty picker markup", () => {
  it("keeps the three modes and adds a one-row pills variant", () => {
    expect(src).toMatch(/aria-label="Campaign difficulty"/)
    expect(src).toMatch(/Story/)
    expect(src).toMatch(/Standard/)
    expect(src).toMatch(/Hard/)
    expect(src).toMatch(/Fights bend so the tale continues\./)
    expect(src).toMatch(/variant\?: "cards" \| "pills"/)
    expect(src).toMatch(/variant === "pills"/)
    expect(src).toMatch(/rounded-full/)
    expect(src).toMatch(/min-h-\[44px\]/)
    expect(src).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/difficulty-picker-markup.test.ts`
Expected: FAIL because `variant` does not exist.

- [ ] **Step 3: Add the pills variant**

Extend the props and branch the render. Cards markup stays the current grid, including each option's `help` line. Pills render labels only, then one caption.

```tsx
export function DifficultyPicker({
  value,
  onChange,
  name = "campaign-difficulty",
  variant = "cards",
}: {
  value: DifficultyMode
  onChange: (mode: DifficultyMode) => void
  name?: string
  variant?: "cards" | "pills"
}) {
  const selectedHelp = OPTIONS.find((opt) => opt.mode === value)?.help ?? ""

  if (variant === "pills") {
    return (
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Campaign difficulty">
          {OPTIONS.map((opt) => {
            const selected = value === opt.mode
            return (
              <button
                key={opt.mode}
                type="button"
                name={name}
                aria-pressed={selected}
                className={cn(
                  "min-h-[44px] rounded-full border px-2 text-center text-sm font-medium",
                  selected ? "border-primary bg-primary/15 text-foreground" : "border-primary/25 bg-muted/30 text-muted-foreground",
                )}
                onClick={() => onChange(opt.mode)}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
        <p className="text-center text-xs text-muted-foreground">{selectedHelp}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Campaign difficulty">
      {OPTIONS.map((opt) => {
        const selected = value === opt.mode
        return (
          <button
            key={opt.mode}
            type="button"
            name={name}
            aria-pressed={selected}
            className={cn(
              "min-h-11 text-sm rounded-md border px-2 py-2 text-left flex flex-col justify-center",
              selected ? "border-primary bg-primary/5" : "border-border bg-muted/30",
            )}
            onClick={() => onChange(opt.mode)}
          >
            <span className="font-medium">{opt.label}</span>
            <span className="text-xs text-muted-foreground leading-snug">{opt.help}</span>
          </button>
        )
      })}
    </div>
  )
}
```

Keep the `OPTIONS` array and its three help strings word for word. `components/hud/settings-panel.tsx` keeps calling `<DifficultyPicker>` with no `variant`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/difficulty-picker-markup.test.ts tests/lib/copy-lint.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/game/difficulty-picker.tsx tests/game/difficulty-picker-markup.test.ts
git commit -m "feat: add a compact difficulty pill row"
```

---

### Task 3: Scenario storefront grid

**Files:**
- Modify: `components/game/scenario-gallery.tsx` (the card list at the `space-y-3` wrapper, around lines 89–127)
- Test: `tests/game/scenario-gallery-markup.test.ts` (existing assertions must still pass; do not weaken them)

**Interfaces:**
- Consumes: `STARTER_SCENARIOS`, `ScenarioGenre`, `npcDefinitionById` (import may become unused)
- Produces: the same `ScenarioGallery` props: `selectedId`, `onSelect`, `onPlay`, `disabled`, `onClearSelection`

- [ ] **Step 1: Confirm the current test, then change the card list**

Run: `pnpm exec vitest run tests/game/scenario-gallery-markup.test.ts`
Expected: PASS before the edit. The test requires the source to contain `Play this scenario`, `min-h-11`, `overflow-x-auto`, `min-w-0`, the genre labels `All`, `Intrigue`, `Heist`, `Romance`, `Academy`, `Mystery`, `Survival`, and no `img` / `CachedArtImage` / `next/image`.

- [ ] **Step 2: Replace the stacked list with a grid**

Delete the `ARCHETYPE_LABELS` map and the `npcDefinitionById` import if nothing else in the file references them. Keep `GENRE_PILLS`, `TONE_LABELS` only if still referenced. After this task, tone labels are unused; delete `TONE_LABELS` too.

Replace the `<div className="space-y-3">` list with:

```tsx
<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
  {visible.map((scenario) => {
    const selected = selectedId === scenario.id
    const genreLabel = GENRE_PILLS.find((pill) => pill.id === scenario.genres[0])?.label ?? scenario.genres[0]
    return (
      <article
        key={scenario.id}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-col gap-2 overflow-hidden rounded-xl border p-3",
          selected
            ? "border-primary bg-primary/10 shadow-[inset_0_0_0_1px_oklch(0.78_0.13_80/0.35)]"
            : "border-primary/25 bg-[oklch(0.14_0.014_55/0.65)]",
        )}
        onClick={() => onSelect(scenario.id)}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base leading-tight text-gilt">{scenario.title}</h3>
          <span className="shrink-0 rounded-full border border-primary/35 px-2 py-0.5 text-[11px] uppercase tracking-wide text-primary">
            {genreLabel}
          </span>
        </div>
        <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">{scenario.tagline}</p>
        <p className="truncate text-xs text-muted-foreground">{scenario.location}</p>
        <button
          type="button"
          className="mt-auto min-h-11 w-full rounded-md border border-primary/40 bg-primary/10 text-sm font-medium hover:bg-primary/15"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation()
            onPlay(scenario.id)
          }}
        >
          Play this scenario
        </button>
      </article>
    )
  })}
</div>
```

Leave the intro copy, the horizontal genre scroller, and "Start without a scenario" in place. The intro paragraph may stay. Do not add images.

- [ ] **Step 3: Re-run the gallery test and copy lint**

Run: `pnpm exec vitest run tests/game/scenario-gallery-markup.test.ts tests/lib/copy-lint.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add components/game/scenario-gallery.tsx
git commit -m "feat: lay starter scenarios out as a card grid"
```

---

### Task 4: Hide the empty adventure box

**Files:**
- Modify: `components/game/campaign-library.tsx` (the `return` after `pinSet`, and the paragraph `No adventures yet. Start one below.`)
- Test: `tests/game/campaign-library-markup.test.ts` must still find `My Adventures`, `Resume`, `min-h-12`, `Story book`, `Archive`, `Restore`, `Archived`

**Interfaces:**
- Consumes: `initialCards`, `variant?: "lobby" | "library"` (default `"lobby"`), `pinnedIds`, `onTogglePin`, `filterAdventures`, `AdventuresToolbar`
- Produces: `null` only for the lobby variant with zero cards. The library variant still renders when empty.

- [ ] **Step 1: Hide the empty lobby box without blanking `/adventures`**

On `ab837b3` the component already has `variant`, a filter toolbar, pin buttons, and this empty paragraph:

```tsx
{!showArchived && active.length === 0 && completed.length === 0 && !showLibraryFilterEmpty ? (
  <p className="text-sm text-muted-foreground">No adventures yet. Start one below.</p>
) : null}
```

That paragraph also appears on the homepage when every adventure is archived, because `active` and `completed` are then both empty. Gate it to the library page, and leave the lobby early.

After the handlers and before `return (`:

```tsx
if (variant === "lobby" && cards.length === 0) return null
```

Replace the empty paragraph with:

```tsx
{variant === "library" && cards.length === 0 && !showLibraryFilterEmpty ? (
  <p className="text-sm text-muted-foreground">No adventures yet. Start one below.</p>
) : null}
```

Keep `showLibraryFilterEmpty` and its copy `No adventures match these filters.` Keep `No archived adventures.` Keep the `Link href="/adventures"` whose text is `My Adventures`. Do not change resume, rename, export, archive, delete, pin, or filter handlers.

- [ ] **Step 2: Run the library tests**

Run: `pnpm exec vitest run tests/game/campaign-library-markup.test.ts tests/game/campaign-library.test.ts tests/game/campaign-library-action-source.test.ts tests/lib/copy-lint.test.ts`
Expected: PASS. The markup test reads the source, so `My Adventures` must remain in the file.

- [ ] **Step 3: Commit**

```bash
git add components/game/campaign-library.tsx
git commit -m "fix: hide my adventures when the library is empty"
```

---

### Task 5: Hero, instant start card, and wide lobby

**Files:**
- Modify: `components/game-lobby.tsx`
- Modify: `components/home-page-client.tsx` (loading skeleton only, the `max-w-lg` wrapper near line 28)
- Modify: `components/auth/account-menu.tsx`
- Modify: `components/content-warning.tsx` (className only)
- Modify: `components/pwa/ios-install-prompt.tsx` (className only)

**Interfaces:**
- Consumes: existing handlers `startChronicle`, `startCustomWorld`, `selectPreviewScenario`, `startSolo`, `handleSinglePlayer`, `handleCreateGame`, `handleJoinWithCode`, plus `DifficultyPicker` `variant="pills"` and a library that already returns null for zero cards
- Produces: the section order in Locked decision 1. `id="lobby-player-name"` stays. `sizes="100vw"` and `priority` stay on the hero image.

- [ ] **Step 1: Make Log in a 44px control**

In `components/auth/account-menu.tsx`, remove `size="sm"` from both `Button`s. Add `min-h-11 h-11 px-3` and replace `bg-background/60 backdrop-blur-sm` with `bg-background`. Keep `href="/account"` for a signed-in user and `href="/login"` with the visible label `Log in` otherwise. Keep the pending state as `return null`.

- [ ] **Step 2: Stop homepage satellites from starting at opacity 0**

In `components/content-warning.tsx`, delete the `reveal` token from the note `className`.

In `components/pwa/ios-install-prompt.tsx`, change the section class from `panel-ornate p-4 space-y-2 reveal reveal-4` to `panel-ornate p-4 space-y-2`.

- [ ] **Step 3: Add coach-on-demand state**

In `GameLobby`, replace the `COACH_REPLAY_EVENT` import with `coachStorageKey` only:

```tsx
import { coachStorageKey } from "@/lib/game/coach-marks"
```

Do not import `COACH_REPLAY_EVENT` in this file after the change. The in-game settings panel still dispatches that event for the play coach.

```tsx
const [coachNonce, setCoachNonce] = useState(0)
const hasAdventures = initialCampaigns.length > 0

const replayLobbyCoach = () => {
  try {
    localStorage.removeItem(coachStorageKey("lobby"))
  } catch {
    /* private mode */
  }
  setCoachNonce((n) => n + 1)
}
```

- [ ] **Step 4: Replace the header**

Remove `corners` from the header. Remove every `reveal` and `reveal-*` class in this file. Shorten the hero. Put `ELDORIA` in the nav as the only `h1`. Keep the existing tagline string.

```tsx
<header className="relative h-[26dvh] min-h-[156px] max-h-[200px] md:h-[30dvh] md:min-h-[200px] md:max-h-[260px] w-full overflow-hidden bg-[oklch(0.11_0.012_55)]">
  <CachedArtImage
    assetKey="landing.hero"
    version="2"
    alt="Eldoria — fantasy realm"
    fill
    priority
    sizes="100vw"
    objectPosition="66% 50%"
    className="object-cover"
    fallbackSrc="/images/hero-banner.png"
  />
  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[oklch(0.09_0.01_55/0.62)] via-transparent to-transparent" />
  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-background from-[8%] via-background/75 to-transparent" />

  <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-3 safe-area-inset-x safe-area-top px-4 py-2">
    <h1 className="font-display text-sm tracking-[0.32em] text-gilt">ELDORIA</h1>
    <div className="flex items-center gap-1">
      <nav className="hidden md:flex items-center" aria-label="Explore">
        <Link href="/worlds" className="inline-flex min-h-11 items-center px-3 text-sm text-foreground/80 hover:text-foreground">
          Worlds
        </Link>
        <Link href="/pricing" className="inline-flex min-h-11 items-center px-3 text-sm text-foreground/80 hover:text-foreground">
          Pricing
        </Link>
      </nav>
      <AccountMenu />
    </div>
  </div>

  <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-5 pb-5 text-center pointer-events-none">
    <p className="max-w-xl text-base text-foreground/95 italic font-sans leading-snug text-balance drop-shadow-[0_2px_14px_oklch(0.05_0.02_55/0.85)]">
      A living romance-and-fantasy novel where you are the hero. Every choice turns the page.
    </p>
  </div>
</header>
```

Do not add a second giant `ELDORIA` title. The Worlds link is `/worlds`, not `/world`.

- [ ] **Step 5: Replace `<main>` order**

Set the main class to:

```tsx
<main className="relative z-10 mt-0 w-full min-w-0 max-w-5xl mx-auto px-4 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))] space-y-6">
```

Render children in this order:

1. Start card, `max-w-xl mx-auto w-full`:

```tsx
<section aria-labelledby="start-adventure-heading" className="story-glass-panel mx-auto w-full max-w-xl p-4 space-y-3 sm:p-5">
  <h2 id="start-adventure-heading" className="font-display text-xl tracking-wide text-gilt">
    Start Your Adventure
  </h2>
  <div className="space-y-1.5">
    <label htmlFor="lobby-player-name" className="text-sm font-medium">Hero name</label>
    <Input
      id="lobby-player-name"
      placeholder="e.g. Lysa, Mira, or your own"
      value={playerName}
      onChange={(e) => setPlayerName(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
      disabled={isCreating}
      className="h-11 min-h-[44px] text-base md:text-base bg-[oklch(0.15_0.014_55/0.7)] border-primary/25 focus-visible:border-primary/50"
      autoComplete="name"
    />
  </div>
  <DifficultyPicker
    variant="pills"
    value={difficulty}
    onChange={(mode) => {
      setDifficulty(mode)
      gameSettings.setDifficulty(mode)
    }}
  />
  <Button
    className="touch-target w-full min-h-[44px] h-12 btn-ember border-0 font-display tracking-wide text-base font-semibold"
    onClick={handleSinglePlayer}
    disabled={isCreating || !playerName.trim()}
  >
    {isCreating ? (
      <><Sparkles className="size-4 mr-2 animate-pulse" />Opening your book…</>
    ) : (
      <><Sparkles className="size-4 mr-2" />Play Free</>
    )}
  </Button>
  <p className="text-center text-xs text-muted-foreground">
    {FREE_DAILY_AI_TURNS} free turns daily · No account needed
  </p>
</section>
```

2. `<IosInstallPrompt />` directly under the card (it returns null until the existing visit rule says otherwise).

3. Returning block, only when there is something to show. Wrap it in `max-w-xl mx-auto w-full space-y-3`:

```tsx
{recap?.continueAdventure ? <ContinueAdventureCard view={recap.continueAdventure} /> : null}
{recap ? <StreakRecapCard recap={recap} /> : null}
{hasAdventures ? <CampaignLibrary initialCards={initialCampaigns} /> : null}
```

4. Coach slot, still inside `max-w-xl`, and only after a click:

```tsx
{coachNonce > 0 ? <Onboarding key={coachNonce} onComplete={() => undefined} /> : null}
```

Do not render `<Onboarding>` anywhere else.

5. Showcase:

```tsx
<div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
  <SampleTurnPreview onSelectScenario={selectPreviewScenario} />
  <DailyChronicleCard
    view={chronicle}
    disabled={isCreating}
    onPlay={(view) => {
      void startChronicle(view)
    }}
  />
</div>
```

6. `<ScenarioGallery>` with the same props it has now (`selectedId`, `onSelect`, `onPlay={(id) => void startSolo(id)}`, `disabled={isCreating}`, `onClearSelection`).

7. One collapsible strip, then the existing panels. Do not change the join or create fields except adding `text-base md:text-base` on both `Input`s:

```tsx
<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
  <button
    type="button"
    className="min-h-11 rounded-md border border-primary/25 px-3 text-sm"
    aria-expanded={showCustomWorld}
    onClick={() => setShowCustomWorld((open) => !open)}
  >
    {showCustomWorld ? "Hide custom world" : "Custom world"}
  </button>
  <button
    type="button"
    className="min-h-11 rounded-md border border-primary/25 px-3 text-sm"
    aria-expanded={showMultiplayer}
    onClick={() => setShowMultiplayer((open) => !open)}
  >
    <Users className="mr-2 inline size-4" />
    {showMultiplayer ? "Hide party play" : "Play with friends"}
  </button>
</div>
```

Keep the `{showCustomWorld ? <CustomWorldBuilder .../> : null}` block and the `{showMultiplayer && ( ... )}` join/create cards immediately after that strip. Keep their handlers.

8. `<ContentWarning />`.

9. The three promise pills (`Choices, not a script`, `Dice when it matters`, `Your story stays in this browser`) and the "How this works" button. Point that button at `replayLobbyCoach`. Keep the `BookOpen` icon. Class: `min-h-11`.

10. `<LobbyPricingTeaser />` with no `hidden`, no `sm:block`, and no `reveal` wrapper.

11. The existing guest paragraph that starts `Play free as a guest.` Keep the signup and upgrade links.

12. `<SiteFooter />`.

13. Keep this sibling after `</main>`:

```tsx
<TermsReacceptDialog
  open={legalStatus === "required" && !legalResolved}
  onResolved={() => setLegalResolved(true)}
/>
```

Delete the old name field that used to sit above `SampleTurnPreview`. There is one `#lobby-player-name`. Delete the old `DifficultyPicker` card that sat under the scenario list. Delete the mobile-only `{FREE_DAILY_AI_TURNS} free turns a day — See plans` link.

- [ ] **Step 6: Match the loading skeleton**

In `components/home-page-client.tsx`, change the pulse hero to `h-[26dvh] min-h-[156px] max-h-[200px]` and the column from `max-w-lg` to `max-w-5xl`, with an inner `max-w-xl mx-auto h-44` pulse for the start card. Keep `overflow-x-hidden` on the loading root.

- [ ] **Step 7: Run the lobby contract tests**

Run: `pnpm exec vitest run tests/game/scenario-gallery-markup.test.ts tests/game/daily-chronicle-markup.test.ts tests/marketing/sample-turn-preview-markup.test.ts tests/pwa/mobile-a11y-source.test.ts tests/growth/invite-card-markup.test.ts tests/game/continue-card-markup.test.ts tests/game/custom-world-builder-markup.test.ts tests/lib/copy-lint.test.ts`
Expected: PASS. If the chronicle regex fails, put the `createGameWithEmptyPlayer` arguments back on one logical call with `view.title, true, false, difficulty, undefined, chronicleSeed(view)` in that order. If the sample-turn test fails, `selectPreviewScenario` is still the function that only `setSelectedScenarioId`s and focuses `#lobby-player-name`, and it still appears above `const startSolo` in the file.

- [ ] **Step 8: Commit**

```bash
git add components/game-lobby.tsx components/home-page-client.tsx components/auth/account-menu.tsx components/content-warning.tsx components/pwa/ios-install-prompt.tsx
git commit -m "feat: put play free on the first screen"
```

---

### Task 6: Lock the new lobby shape in a markup test

**Files:**
- Create: `tests/marketing/homepage-lobby-markup.test.ts`

**Interfaces:**
- Consumes: the source produced by Tasks 1–5
- Produces: a regression net for Screen 1 order, width, nav hrefs, and the opacity trap

- [ ] **Step 1: Write the test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("homepage lobby redesign", () => {
  it("puts the start card on screen 1 and widens the page", () => {
    const lobby = read("components/game-lobby.tsx")
    const start = lobby.indexOf('id="start-adventure-heading"')
    const play = lobby.indexOf("Play Free")
    const library = lobby.indexOf("<CampaignLibrary")
    const preview = lobby.indexOf("<SampleTurnPreview")
    const gallery = lobby.indexOf("<ScenarioGallery")
    expect(start).toBeGreaterThan(-1)
    expect(play).toBeGreaterThan(start)
    expect(library).toBeGreaterThan(play)
    expect(preview).toBeGreaterThan(play)
    expect(gallery).toBeGreaterThan(preview)

    expect(lobby).toMatch(/max-w-5xl/)
    expect(lobby).toMatch(/max-w-xl/)
    expect(lobby).toMatch(/md:grid-cols-2/)
    expect(lobby).toMatch(/id="lobby-player-name"/)
    expect(lobby).toMatch(/min-h-\[44px\]/)
    expect(lobby).toMatch(/text-base md:text-base/)
    expect(lobby).toMatch(/variant="pills"/)
    expect(lobby).toMatch(/Start Your Adventure/)
    expect(lobby).toMatch(/No account needed/)
    expect(lobby).toMatch(/FREE_DAILY_AI_TURNS\} free turns daily/)
    expect(lobby).toMatch(/href="\/worlds"/)
    expect(lobby).toMatch(/href="\/pricing"/)
    expect(lobby).toMatch(/hasAdventures[\s\S]{0,120}<CampaignLibrary/)
    expect(lobby).toMatch(/coachNonce > 0[\s\S]{0,80}<Onboarding/)
    const librarySrc = read("components/game/campaign-library.tsx")
    expect(librarySrc).toMatch(/variant === "lobby" && cards\.length === 0/)
    expect(librarySrc).toMatch(/return null/)
    expect(librarySrc).toMatch(/href="\/adventures"/)
    expect(librarySrc).toMatch(/variant === "library" && cards\.length === 0/)
    expect(read("components/auth/account-menu.tsx")).toMatch(/min-h-11/)
    expect(lobby).toMatch(/sizes="100vw"/)
    expect(lobby).toMatch(/priority/)
    expect(lobby).not.toMatch(/className="[^"]*\bcorners\b/)
    expect(lobby).not.toMatch(/\breveal\b/)
    expect(lobby).not.toMatch(/No adventures yet/)
    expect(lobby).not.toMatch(/max-w-lg/)
    expect(lobby).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)

    const gallerySrc = read("components/game/scenario-gallery.tsx")
    expect(gallerySrc).toMatch(/grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3/)
    expect(gallerySrc).toMatch(/line-clamp-2/)

    const home = read("components/home-page-client.tsx")
    expect(home).toMatch(/max-w-5xl/)
    expect(home).not.toMatch(/max-w-lg/)

    const warning = read("components/content-warning.tsx")
    expect(warning).not.toMatch(/\breveal\b/)
    const install = read("components/pwa/ios-install-prompt.tsx")
    expect(install).not.toMatch(/\breveal\b/)
  })
})
```

- [ ] **Step 2: Run it**

Run: `pnpm exec vitest run tests/marketing/homepage-lobby-markup.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add tests/marketing/homepage-lobby-markup.test.ts
git commit -m "test: lock the homepage first-screen layout"
```

---

### Task 7: Full verification

**Files:** none

- [ ] **Step 1: Run the project checks**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: all three exit 0.

- [ ] **Step 2: Spot-check the two viewports**

With `pnpm dev` (or the existing dev server), open `/` at 390×844 and at 1280×800 before accepting cookies.

Confirm at 390×844:

- The cookie bar is one opaque strip. The three buttons sit on one row. The bar does not cover the Play Free button.
- Hero name, Story / Standard / Hard, and Play Free are visible without scrolling.
- There is no "No adventures yet" box and no "Start on a choice / Got it" card.
- The page does not scroll sideways.

Confirm at 1280×800:

- The column is wider than 512px, capped near `max-w-5xl` (64rem), with empty background only outside that column.
- Worlds (`/worlds`) and Pricing (`/pricing`) show in the header. Log in is at least 44px tall.
- Starter scenarios are three columns. Preview a turn and Daily Chronicle sit side by side.
- Pricing teaser and footer are visible when you scroll to them (they are not stuck at `opacity: 0`).

Confirm a library with one campaign still shows Continue (when recap has `continueAdventure`) and My Adventures under the start card, and that Play Free is still the first card.

- [ ] **Step 3: Commit only if a check forced a fix**

If verification required a code change, commit that fix on its own with a message that names the failure. Do not commit `docs/plans/homepage-redesign.md`.

## Spec coverage

| Requirement | Task |
| --- | --- |
| Atmospheric hero, no stray `.corners`, smooth bottom vignette, nav `ELDORIA`, desktop `/worlds` + `/pricing`, 44px Log in | Task 5 |
| Start card on Screen 1 at 390×844 and 1280×800: name, 3 pills, Play Free, `12 free turns daily · No account needed` | Tasks 2 and 5. The "12" is `FREE_DAILY_AI_TURNS` from `lib/billing/catalog.json` (`freeDailyTurns: 12`). |
| My Adventures and Continue only when the player has at least one adventure. `/adventures` still renders an empty library. | Tasks 4 and 5 |
| Coach card gone from first paint | Task 5 |
| Opaque cookie bar, one button row, ≤84px, safe area, 44px targets | Task 1 |
| `max-w-5xl`, start card `max-w-xl`, scenario grid, preview + chronicle side by side from `md`, custom world + co-op strip | Tasks 3 and 5 |
| Pricing teaser + footer without a `.reveal` opacity trap | Task 5 (remove classes; do not edit `globals.css`) |
| PG-13, no SQL, no paid API, no extra LLM, Safari 44px / `text-base`, no 375px overflow | Global constraints, every task |
| Existing interactions and markup contracts | Tasks 3, 5, and 7 |

## Out of scope

- In-game HUD, character creator, pricing page layout, and the play coach (`CoachMark` `markId="play"`).
- New art, new fonts, new npm packages, and any new route. `/worlds` and `/adventures` already exist.
- Rewriting starter-scenario, chronicle, or sample-turn copy.
- Changing cookie storage shape (`{ v: 1, analytics }`) or the preferences dialog fields.
