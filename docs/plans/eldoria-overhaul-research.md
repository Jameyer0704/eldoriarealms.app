# Eldoria overhaul — research synthesis

Verified against the app at `cfdcd8b`. This note is input for `docs/plans/eldoria-overhaul-roadmap.md` and for Release 1 in `docs/plans/wave25-platform-redesign-auth-gate.md`. It does not change the product.

The public face of Eldoria is an elegant fantasy RPG. Heat past a PG-13 romance stays inside the existing opt-in mode for signed-in players who have confirmed they are 18 or older. That mode is never named on public, SEO, share, billing, or email surfaces. Fiction limits already in `lib/ai/fiction-limits.ts` stay: no minors in sexual content, no real people.

## What the game already is

Counting the catalogs on `main`:

| Layer | Today | Where |
| --- | --- | --- |
| Regions | 7, one mood line each | `lib/world/eldoria-bible.ts` |
| Factions | 5 | same file |
| Named cast | 10 | `lib/world/npc-cast.ts` |
| Items | 58 | `lib/game/content/items.ts` |
| Spells | 69 | `lib/game/content/spells.ts` |
| Ancestries / classes / backgrounds | 12 / 12 / 13 | `lib/game/content/` |
| Hero look axes | lineage, presentation, build, height, eyes, hair, features, attire, vibe, plus a companion | `lib/game/appearance.ts` |
| Bonds | affection, trust, tension, boundaries, promises, journal | `lib/game/story-memory.ts` |
| Pace presets | including "Slow-burn tension" | `lib/game/pacing-note.ts` |
| Choices | 3–4 lines parsed from `[CHOICES]`, no stake shown before the tap | `lib/game/dm-choices.ts` |
| Return | continue card shows name, place, quest, streak. The lobby can also show an unfiltered narration quote | `components/game/continue-adventure-card.tsx`, `components/game/streak-recap-card.tsx` |

`formatWorldBibleForPrompt` already sends one region when the location string matches. When it does not match, it sends every region and every faction. That is the token leak a later release has to close.

A billed turn is already more than one model call. `lib/billing/cost.ts` plans 8,000 input and 200 output tokens, times 1.7 narration calls, on `grok-4.20-0309-non-reasoning` at $1.25 / $2.50 per million. `updateStoryMemoryFromTurn` is a further `generateText` on every turn (`app/actions/game-engine-actions.ts`), capped at 700 output tokens, on the same utility model unless `XAI_UTILITY_MODEL` is set. New systems have to fold into those two calls. A third call per turn is out of policy.

## Meaningful play, not more buttons

Salen and Zimmerman define meaningful play in two steps. Descriptively, meaning is the relationship between an action and the system's outcome. Evaluatively, that relationship has to be **discernable** (the player can perceive the outcome) and **integrated** (the outcome changes the wider game, not only the next sentence). A core mechanic is the action players repeat. Micro-choices only matter when they accumulate into a macro trajectory, the way a single move in Go is both a local fight and a change to the board. [Salen and Zimmerman, *Rules of Play*, MIT Press, 2004](https://mitpress.mit.edu/9780262240451/rules-of-play/).

Eldoria's repeated action is already "read, choose, see the world answer." The missing half is discernability. The three choices do not say what they risk, and nothing on the return card proves the last choice is still in the story. Adding more meters would be a new button row. Showing the stake before the tap, then showing its consequence in the next scene and again when the player comes back, completes the mechanic that already exists.

Schenk's periodic-dilemma test is the same idea in operational form: a choice is meaningful when the player can see the cost, the options are not trivial, and the result is not fully predictable. [Schenk, "Replayable Games," Game Developer, 2021](https://www.gamedeveloper.com/design/replayable-games---game-mechanics-as-periodic-dilemma-generators-pdg-). Three lanes — risk, heart, and wit — are enough. A fourth lane, or a dice puzzle on every beat, would dilute the dilemma.

Hopson describes variable-ratio rewards as the schedule that produces a steady rate of play, because the next reward might arrive on this action. He also notes that a fixed ratio produces a pause right after the reward, which is how players walk away. [Hopson, "Behavioral Game Design," Game Developer, 2001](https://www.gamedeveloper.com/design/behavioral-game-design). Loot and surprise turns can use that schedule. Relationship progress must not. A bond that jumps at random teaches the player that care is a slot machine. Trust should move a small, stated amount when the player spends a heart choice, and stay still when they don't. The surprise belongs in the prose, not in the meter.

Ryan and Deci's self-determination theory is the check on retention features. People persist when they feel autonomy, competence, and relatedness. Rewards that control behavior undermine autonomy. [Ryan and Deci, "Self-Determination Theory and the Facilitation of Intrinsic Motivation," *American Psychologist* 55, 2000](https://doi.org/10.1037/0003-066X.55.1.68). An open promise the player made is a reason to return. A fake countdown, a streak that shames a missed day, or a "only 2 left" on an infinite story is a dark pattern. Brignull's deceptive-design work is the ban list: disguised ads, confirmshaming, and manufactured urgency. [deceptive.design](https://www.deceptive.design/). Eldoria does not ship those.

## Interactive fiction

Emily Short's practical rules match the engine we have:

- Agency requires that the player can guess the *kind* of result before they act. If they cannot, they are only supplying energy. [Short, "Types of Action and Types of Agency," 2009](https://emshort.blog/2009/03/03/types-of-action-and-types-of-agency/).
- A set-piece uses the same verbs as the rest of the game, offers fewer and more expressive choices, and closes off sightseeing until the crisis resolves. [Short, "The Set-Piece or Crisis," 2011](https://emshort.blog/2011/07/14/plotting-for-interactivity-the-set-piece-or-crisis/).
- A confirmation ladder (are you sure, it is getting worse, are you still sure) is how a dangerous choice gains weight without a new combat system. [Short, "Small-Scale Structures in CYOA," 2016](https://emshort.blog/2016/11/05/small-scale-structures-in-cyoa/).
- Pacing alternates open stretches with tight ones. The tight stretch accelerates into a cliffhanger. The open stretch is where the player spends, talks, and decides when to leave. [Short, "Pacing Storylet Structures," 2020](https://emshort.blog/2020/01/21/pacing-storylet-structures/).

The DM prompt already demands a `[CHOICES]` block and forbids that block on a roll-only reply. Release 1 should make each line declare a lane, and the next narration's first sentence should show the consequence. That is one system. It is not a new storylet engine, a new combat HUD, or a new dice theater.

## What romance readers actually ask for

The March 2024 Babelio / *Livres Hebdo* study surveyed 7,030 readers online (5–18 March 2024, 50 questions). Among the 2,869 romance readers who know the word "trope," the favorite-trope chart (multiple answers) runs, from the published bars: enemies-to-lovers 62%, slow burn 53%, forced proximity 50%, forbidden love 49%, friends-to-lovers 47%, fake dating 45%, then grumpy/sunshine, second chance, love triangle, and revenge lower. Fantasy and historical settings were the most common "other" frames. Readers asked for a worked plot, tension, suspense, and cliffhangers, and they asked for a healthy bond that does not romanticize non-consent. The study's own heading says a majority appreciate sex scenes, and it prints 51.4% under "appreciated." Readers are split on dark romance. [Babelio / Livres Hebdo, "Romance : les lectrices à cœur ouvert," March 2024 (PDF)](https://www.livreshebdo.fr/sites/default/files/2024-03/Etude%20Babelio%20romance%202024.pdf). [Actualitté's write-up](https://actualitte.com/article/116415/edition/etude-babelio-les-lecteurs-de-romance-en-france) names the same top of the list: enemies-to-lovers, then slow burn, forced proximity, forbidden love, friends-to-lovers.

Two craft notes keep the heat from arriving before the bond:

- Slow-burn new-adult romance that sells tends to run 60,000–70,000 words because readers want the wait. A short slow burn feels like a skipped middle. [The Romance Genre Specialist, 29 Feb 2024](https://www.theromancegenrespecialist.com/post/a-guide-to-writing-contemporary-romance-novels).
- Pacing is a roller coaster: too fast and the feeling is unearned, too slow and it stalls. Consent belongs inside the scene, including the practical kind, without a lecture. Mechanics that ignore bodies ("octopus limbs") throw the reader out. [Writer's Digest, 21 March 2024](https://www.writersdigest.com/write-better-fiction/5-things-romance-writers-do-to-win-over-readers).

Implications, given our rules:

- The public game sells enemies-to-lovers, slow burn, forced proximity, and found-company chemistry. It does not sell heat.
- The player controls pace. The preset "Slow-burn tension" already exists. Release 1 does not add a second pace control.
- Explicit scenes stay inside the existing opt-in mode. The static library, the marketing pages, and the return card never contain them. A majority interest in sex scenes is not permission to put them on the homepage.
- Consent is a DM rule that already exists in the content guidelines. The new choice lane named Heart is flirtation and care at PG-13 on the public path. It is not a shortcut around the mode gate.
- Dark romance is a split taste. It stays opt-in. The default tone stays candlelit intrigue with real danger, which the bible already states.

## Retention that respects the reader

The hooks that fit the research, without dark patterns:

| Hook | Why it works | What we will not do |
| --- | --- | --- |
| An open promise on the return card | Integrated consequence. The player authored it. | A fake "expires in 2 hours" |
| A bond word that moves only when a heart choice lands | Discernable relatedness. Competence: they can see the relationship grow. | Random affection, pity banners, shame for a missed day |
| The existing streak, shown as a quiet day count | A ritual, already shipped | Loss aversion copy ("you'll lose your streak") |
| A collection of places, items, and companions | Mastery and a reason to explore | Pay-to-unlock story beats, artificial scarcity |
| A cliffhanger that is the last open thread | Short's tight ending | Withholding the next chapter behind a paywall tease |

The lobby quote is the hazard. `loadLobbyRecap` can place a raw narration line on `StreakRecapCard`. `quoteShareState` in `lib/game/quote-share.ts` already marks mature-mode excerpts and explicit language as private. The return line has to pass that function. If it fails, the card shows no quote. It does not show a wink about the hidden mode.

## Mobile UX for a phone-first reader

About 90% of players are on iPhone Safari. The audience is women 18–25, which changes density, not the romance rating of the marketing site.

- Apple asks for a hit region of at least 44×44 pt, a press state, and a single primary button. A primary button is the one people are most likely to choose. A destructive action does not get that role. [Apple Human Interface Guidelines, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons).
- Nielsen Norman Group, citing Parhi, Karlson, and Bederson, treats about 1 cm × 1 cm as the floor for a touch target, and larger for a primary action or for use while walking. Fitts' law is why a small target is slower, not only "harder to tap." [NN/g, "Touch Targets on Touchscreens," 2019](https://www.nngroup.com/articles/touch-target-size/).
- Luke Wroblewski's *Mobile First* puts primary actions in the thumb's easy arc and moves hard-to-undo actions out of that arc. [Wroblewski, *Mobile First*, chapter 5](https://www.lukew.com/mobilefirst/07-chapter-5/index.html).
- Hoober's 2013 observations (summarized in later mobile-design writeups) found grip is not stable: one-handed use was common and not universal, and a third of one-handed users led with the left thumb. A single right-thumb diagram is not a layout. Wide controls at the bottom, with 44 pt targets, cover both thumbs. [LAIN, "Mobile App Design Guide," 2026, summarizing Hoober](https://lainagency.com/resources/mobile-app-design-guide).

The current lobby violates the primary-action rule. It shows a start card, difficulty, an install prompt, a continue card, a streak, a library, a sample turn, a daily chronicle, six scenario cards, custom world, multiplayer, a content note, and three chips. Release 1 cuts that to one filled action and a sheet. It does not invent a new information architecture per page.

Inputs stay at least 16 px so iOS does not zoom. The existing `100dvh` shell and the composer transform that follows `--ios-keyboard-offset` stay. Those are already the right keyboard behavior.

Type: Fraunces for titles and story, Outfit for UI. Both are free on Google Fonts via `next/font`. Cinzel reads as a metal logo. A literary serif plus a plain sans is the pairing that can feel expensive without clutter.

Contrast and focus are part of the quality bar, not a later pass. Muted text has to stay readable on the plum ink. Every choice is a real `<button>` whose accessible name includes the lane ("Heart: Ask him to wait"). `prefers-reduced-motion` zeros `--dur-court`. One press state on the primary button is the micro-interaction. A page of bouncing cards is not.

## AI cost, before any new catalog

Prices used below are the ones already locked in `lib/billing/cost.ts` and `lib/ai/provider.ts`, plus the cache-read price on the OpenRouter Grok 4.20 page.

| Piece | Rate | Source |
| --- | --- | --- |
| Grok 4.20 input / output | $1.25 / $2.50 per 1M | `XAI_INPUT_USD_PER_MILLION`, `XAI_OUTPUT_USD_PER_MILLION` |
| Grok cache read | $0.20 per 1M (writes free; OpenRouter also states cache reads at 0.25× input, and the model page lists $0.20) | [OpenRouter prompt caching](https://openrouter.ai/docs/guides/best-practices/prompt-caching), [Grok 4.20](https://openrouter.ai/x-ai/grok-4.20) |
| Venice (opt-in narration) | $0.20 / $0.90 per 1M | `VENICE_*` in `lib/billing/cost.ts` |
| DeepSeek V4 Flash failover | $0.09 / $0.18 per 1M | provider comment |
| Llama 3.1 8B summaries | $0.05 / $0.08 per 1M | `SUMMARY_USD_*` |
| Scene image | about $0.03 plus a short prompt | `IMAGE_USD_EACH` |

**One PG-13 billed turn today**

- Narration: 8,000 × $1.25/1M + 200 × $2.50/1M = **$0.0105** per call, × 1.7 = **$0.0179**.
- Memory update, planning estimate (3,000 input, 400 output, same Grok price, one call): 3,000 × $1.25/1M + 400 × $2.50/1M = **$0.0048**.
- Story summary every 15 turns on Llama is about $0.00016 per summary, under $0.00002 per turn. Ignored in the rounded total.
- **About $0.023 per PG-13 turn. About 16,600 input tokens and 740 output tokens**, counting the 1.7 narration calls plus the memory call.

**One opt-in turn today** is cheaper on narration (8,000 × $0.20/1M + 200 × $0.90/1M = $0.0018, × 1.7 ≈ $0.0030) and still pays the Grok memory call ($0.0048), so **about $0.0078**. Do not "save money" by steering players into that mode. The public path is the expensive one, and it stays the public path.

A free player who uses all 12 daily turns for 30 days costs about 360 × $0.023 = **$8.30** in text, before images. A Hero month of 200 turns is about **$4.60** in text. The 3× margin rule in `lib/billing/cost.ts` still holds at these rates. It stops holding if a later release pastes the whole catalog into the prompt.

**What blows the number**

500 item blurbs at ~40 tokens each is 20,000 input tokens. At Grok input prices, × 1.7 narration calls, that is about **$0.043 extra per turn**, roughly tripling the text cost. The same math applies to "send every sub-area of every region." Retrieval of the rows that are actually in the scene (a cap of 8) is about 320 tokens, or **under $0.001** extra per turn.

**What actually cuts the number**

Grok caching is automatic when the prefix is stable. OpenRouter's sticky routing keeps a cache warm for about 60 minutes. [OpenRouter prompt caching](https://openrouter.ai/docs/guides/best-practices/prompt-caching). `buildDmSystemPrompt` is already described in code as a cache-friendly prefix, but the memory, the party, and the location are interpolated into that same string, so the prefix changes every turn and the cache misses. The cost release has to split a stable prefix (rules, style, output contract) from a volatile tail.

Moving the memory update to Llama 3.1 8B, which we already pay for summaries, drops that call from about $0.0048 to about $0.0002 (3,000 × $0.05/1M + 400 × $0.08/1M). That is the same call, not a new one. Quality has to be checked: the JSON must still parse. If it does not, the release does not ship the swap.

Cached narration after the catalog is in, using a 4,000-token stable prefix and a 4,670-token fresh tail (the extra tail is the Release 1–4 prompt growth, estimated below in the roadmap): 4,000 × $0.20/1M + 4,670 × $1.25/1M + 200 × $2.50/1M ≈ **$0.0071** per call, × 1.7 ≈ **$0.012**, plus $0.0002 memory ≈ **$0.012 per PG-13 turn**. That is about half of today's $0.023, with more world in the prompt, not less.

These are planning estimates from the constants in the repo and the published token prices. They are not a trace of production `usage` fields. The cost release should log `cached_tokens` before anyone treats $0.012 as measured.

## What this means for the releases

Quality outranks speed. Each release finishes a few systems. The catalog is its own release because 500 hand-written entries cannot share a pass with a redesign. The cost work is its own release because a wrong model swap would cheapen the prose, and it has to come after the prompt has a stable prefix worth caching. Character craft and places are separate releases so neither is a pile of thin dropdowns.

Release 1, specified in the wave 25 plan, is the three systems that make the current game feel finished: one visual language, an account before any token is spent, and a choice the player can understand and find again tomorrow. It adds on the order of 150 input tokens to the narration prompt and no new model call. Later releases are not allowed to start until that release's visual QA and playtest checklist pass.
