# Eldoria bestiary

Open `/bestiary` directly. Search the 21 standard creatures by name, filter by type or sort by name, challenge rating, armor class or average HP. Open any number of entries for field notes and hit dice. **Reading the stats** explains the abbreviations and dice notation.

Use **Compare** above the list to pick any two creatures. To start from a field note, choose **Compare** in that entry. Close the dialog with its close button or Escape, search again and add a second creature. The list marks selected entries. When both slots are full, **View comparison** opens the current pair. Change either selection in the dialog to replace it.

Search and sorting preserve open entries, including temporarily hidden ones. **Clear filters** keeps the sort, notes and comparison and returns focus to search. **Clear comparison** empties only the two slots. These choices live in memory for the current page.

## Scope and data

The local base is `cd29a5ed60c72534e0f3e88fe3fb8059ec5fbfcc` from `codex/hero-start-confirm`. The two new directories were absent at that commit and in the other checked worktrees. The Explore, World 2D and play screen plans reserve separate UI areas. This change adds no link to shared navigation and makes no edits to the board, combat panels, rules, saved data or dependencies.

- `app/bestiary/page.tsx` renders the page heading, glossary and initial index. The moonlit grove is an existing local background.
- `app/bestiary/catalog.ts` pairs hand-written field notes and guide categories with exact copies of the reference values from `lib/game/monsters.ts`. Encounter values can vary. The guide has no live session data.
- `app/bestiary/creature-index.tsx` handles the list, filters and comparison choices. Native disclosures keep the reference readable before hydration.
- `app/bestiary/creature-comparison.tsx` shows the full roster in two selectors, prevents duplicates and presents the chosen values in a table with row and column headings.
- `app/bestiary/bestiary.module.css` scopes the layout, sticky labels, comparison dialog, large-text reflow and forced-color styles to the guide.

The game exposes a fuzzy lookup and keeps the roster private. The guide checks each curated key against the returned name and omits mismatches. A search string never enters that lookup. The game key `spider` is labeled Giant Spider to match its stat block. To add a new standard creature, add its exact key, type and field note to the guide, assign a symbol, and update the roster test. Keep encounter-specific HP and generated opponents out of the guide.

## Repeat the offline checks

Run this PowerShell block at the isolated worktree root. It resolves the existing local dependencies beside the common Git directory, disables environment-file loading and restricts discovery to the four suites below. It does not start the game or require a local installation in this worktree.

```powershell
$gitDir = git rev-parse --path-format=absolute --git-common-dir
$deps = Join-Path (Split-Path -Parent $gitDir) 'node_modules'
@'
import { pathToFileURL } from "node:url"
import { tmpdir } from "node:os"
const root = process.cwd().replaceAll("\\", "/")
const deps = process.argv[2].replaceAll("\\", "/")
const { startVitest } = await import(pathToFileURL(deps + "/vitest/dist/node.js"))
const alias = { "@": root }
for (const dep of ["react", "react-dom", "next", "lucide-react", "vitest"]) {
  alias[dep] = deps + "/" + dep
}
const include = [
  "tests/bestiary/**/*.test.ts",
  "tests/game/monsters.test.ts",
  "tests/game/world-view.test.ts",
]
const run = await startVitest("test", [], {
  root, include, config: false, watch: false, run: true, cache: false, maxWorkers: 1,
}, {
  root, configFile: false, envDir: false, publicDir: false,
  cacheDir: tmpdir() + "/eldoria-bestiary-check",
  css: { postcss: { plugins: [] } }, resolve: { alias },
  server: { fs: { allow: [root, deps] } },
})
await run.close()
'@ | node --input-type=module - $deps
```

| Suite | Passed | Coverage |
| --- | ---: | --- |
| `tests/bestiary/catalog.test.ts` | 2 | Roster, copied values, rejected partial and missing matches |
| `tests/bestiary/page.test.ts` | 13 | Initial HTML, search, filters, sort, focus, open notes, return link, comparison values, duplicate prevention and independent resets |
| `tests/game/monsters.test.ts` | 11 | Existing monster lookup and fallback behavior |
| `tests/game/world-view.test.ts` | 33 | Existing navigation, confirmed enemies and health, battle outcomes and loot |

All 59 tests passed with Vitest 4.1.6. The page tests supply the two dialog methods missing from jsdom. Strict TypeScript and ESLint checked the six new TypeScript files. Prettier checked those files and the CSS module.

The following checks ran separately in offline Chromium using locally compiled React markup, hydration, the project CSS, local artwork and fallback fonts. The checks covered native dialog behavior and all 420 ordered pairs of distinct creatures. Each pair showed the expected names, types, armor class, average HP, challenge rating and hit dice. The full Next.js shell, account services, production build and repository-wide suite were outside this check.

## Browser checks

1. Open both Wolf entries, reorder them by challenge, and confirm each note and dice expression stays with the correct creature. Search for `giant spider` and `spider`. Both return the same entry.
2. Combine Wolf with Undead. Confirm zero matches and clear the filters. Both previously opened notes should return and focus should move to search. Tab through the entries, toggle with Enter or Space and use **Back to search**.
3. Use **Compare** inside Dire Wolf. The second selector should disable Dire Wolf. Press Escape to return to the same button. Search for Giant Spider and add it from its entry. The table should show 37 and 26 average HP in that order.
4. Try an empty search result and reopen the comparison from the toolbar. Replace the two choices with Rat and Kobold. Check ratings of 0 and 1/8 and hit dice of 1d4 and 2d6-2. Clear the pair and confirm that focus returns to the first selector and that the list filters are unchanged.
5. Inspect the index, expanded entries and dialog at 320–1280 px widths and 100–200% root text sizes. Check the three-digit HP value for Young Dragon and the long type for Owlbear. Scroll to check the pinned names in the comparison. At large text sizes on narrow screens the list places the full labels beside the numbers.
6. Check the header over the artwork, then turn on forced colors. The background image should disappear and the arrows should inherit system colors.

The browser checks covered 70 width and text-size combinations for each of the index, expanded list and dialog. Axe reported no violations in seven states. For contrast cases axe left unresolved, separate checks measured a minimum ratio of 5.38 to 1 over the artwork and 9.46 to 1 for dialog text.
