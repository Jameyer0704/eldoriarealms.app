# Eldoria Top-Down 2D Open World — Rivervale + Harbor Water Fix (`tiles-v1.2`): Provenance Log

**Author:** Lyra Voss, Art & UI Director · **Date:** Dec 19, 2026  
**Status:** Local only; no git commit, push, or deploy. Written to the law bot's AI-assisted provenance template. Not attorney review.  
**Rights:** **UNKNOWN.** Provider terms on commercial use are not yet confirmed. Never claimed as original work.

## What changed

- Only `water.png` is new. It fixes the v1.1 water regression (flat teal horizontal bands, no texture or highlights).
- All other v1.1 sheets, `.tsj`/`.tsx`, the sample `.tmj`, and the v1.1 contact/seamless images are byte-identical copies of `tiles-v1.1/` (verified with `cmp`).
- **Tile IDs:** all 20 water ids, names, positions and the id-0 animation (frames 0,1,2 at 420 ms) are unchanged. `water.tsj` and `water.tsx` are identical to v1.1. No id changed position or meaning.
- **No new generation:** `water.png` was rebuilt by scripted edits from the existing v1.1 raw `raw/raw-water-v11b.jpg` (copied here unchanged, C2PA kept).

## Rights Statement (Law Bot Template)

- **water.png** (256x320 RGB, 118,612 bytes, SHA-256 `f12827fa5222ff2616cfbaf8a126db3c789e9ded3f8502e10a0756d1ef7bd234`): AI-assisted tilesheet derived on 2026-12-19 from `raw/raw-water-v11b.jpg`, which was generated on 2026-12-19 with the assistant's built-in image generation tool (C2PA manifest "xAI Grok Imagine" v0.0.0; model and version not recorded) from a prompt written for ValidatedHire; human/scripted edits: 256x256 crop, offset-and-blend toroidal seamless synthesis, Lanczos downsampling to a seamless 64x64 base, contrast lift and soft specular-glint boost, circular-orbit animation frames, edge-locked variants, gentle vertical depth gradient on ids 18-19, and re-texturing of the water area of shore/quay ids 4-15 while keeping their sand, foam and stone pixels. Shore, quay, sand and foam pixels come from `tiles-v1.1/water.png`. Used under the provider's terms as of 2026-12-19; provider terms on commercial use: not yet confirmed (Rights: UNKNOWN). No copyright is claimed in AI-generated elements; ValidatedHire claims rights only in its own human-authored selection, arrangement, and edits.
- Other sheets: see `tiles-v1.1/PROVENANCE.md`; unchanged copies.

## Source raw

### raw/raw-water-v11b.jpg
- **Origin:** copied unchanged from `tiles-v1.1/raw/raw-water-v11b.jpg` (generated 2026-12-19 23:45:28 ET)
- **Generator:** the assistant's built-in image generation tool; C2PA manifest "xAI Grok Imagine" v0.0.0, model and version not recorded
- **SHA-256:** `8197c334e94d5ec7ecc7f924d7316ca5da31a00d1b625c3c824940dd34e00afc`, C2PA present
- **Exact prompt:** "premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Pure flat close-up calm river-teal and deep estuary water surface texture (#163036, #24454A, #365C60, #4C7278) with gentle, broad, organic horizontal hand-painted ripples and tiny pale-teal wave highlights; NO vertical streaks, NO glare spot, NO objects, NO shoreline, completely uniform brightness edge to edge. Flat close-up 90-degree top-down seamless game texture ONLY, fills the ENTIRE square frame edge to edge with uniform scale and even lighting, NO docks, NO boats, NO buildings, NO trees, NO characters, NO horizon, NO border, NO grid lines, no photorealism, no 3D render, no pixel art."

## Checks

- 3x3 repeat of ids 0,1,2,3,16,17: no visible seams (wrap-edge difference close to interior neighbour difference).
- Ids 18 (mid) and 19 (abyss) carry a vertical depth gradient, so they tile left-right but are meant as single transition rows top-bottom.
- Animation: frames 0 -> 1 -> 2 -> 0 loop via a circular orbit of the ripple field (period 3).
- Known limitation: in the sample map only gid 41 (id 0) is animated; ids 16/17/18/19/3 are static, as in v1.1.

## Files (26 files; over 250 KB: 0)

- `buildings.png` — 512x320 RGBA, 243,625 bytes, 2026-12-19 23:51:31 ET, SHA-256 `22a65a5bd5fad24bc1df9bac301305840c650767d7ee9fe16c7944e63f13059b`
- `buildings.tsj` — text, 2,718 bytes, 2026-12-19 23:51:31 ET, SHA-256 `daa915c91c34a0de611f990b27abdf17a0440abcbb86bcc88ea322ec47819059`
- `buildings.tsx` — text, 1,843 bytes, 2026-12-19 23:51:31 ET, SHA-256 `8a08b5c5e414eed8f44377de39154af9456c88c4456885a5cf67fff4419dbb8a`
- `decals.png` — 512x256 RGBA, 80,104 bytes, 2026-12-19 23:51:31 ET, SHA-256 `54fa6f1f1ccfc28944e07c6a81cf27219024abb792676b844a1d8819487768b5`
- `decals.tsj` — text, 2,265 bytes, 2026-12-19 23:51:31 ET, SHA-256 `2ccc3665656ff8182f3a45c5b1ce149df4d17f7ff3c7b47e66d5c5a78fa95c9c`
- `decals.tsx` — text, 1,558 bytes, 2026-12-19 23:51:31 ET, SHA-256 `05bb13cbfbeb0325ceccbcdbec8e46d532e312a492cfe6d00eb229e78ffed8e4`
- `harbor-street-sample-preview.png` — 960x672 P, 188,874 bytes, 2026-12-19 23:59:02 ET, SHA-256 `275246ea6d1f89b32d4433d25f0766d3cb286a557f9de34f5395102f70988bfa`
- `harbor-street-sample.tmj` — text, 20,984 bytes, 2026-12-19 23:51:31 ET, SHA-256 `6cc505c1f4f23193f9b6f35c2a9650946782ffb4e4365c27a3959faeb920bee9`
- `interiors.png` — 256x192 RGB, 70,725 bytes, 2026-12-19 23:51:31 ET, SHA-256 `74ace0cae065fc5778ff511708de1724e96d4886cf954a3bfc5fdad251b717fa`
- `interiors.tsj` — text, 1,025 bytes, 2026-12-19 23:51:31 ET, SHA-256 `84dbfe8fb1ca2d9a8c2bb6cdd7229fbf2ab3d554934ef335998b3b619fd80dd2`
- `interiors.tsx` — text, 738 bytes, 2026-12-19 23:51:31 ET, SHA-256 `192467c641fd99713b2b8287a86c7aeab201b14e248a1226f084a93d394384aa`
- `props.png` — 512x256 RGBA, 171,415 bytes, 2026-12-19 23:51:31 ET, SHA-256 `74f2327bc84f20dc26bb7cffb758354987adac57424a3c5b33e4c527506fc59a`
- `props.tsj` — text, 2,070 bytes, 2026-12-19 23:51:31 ET, SHA-256 `75aa55727bedf609abed86c8b4e90821308efc9909fd987286d230e85064f13c`
- `props.tsx` — text, 1,363 bytes, 2026-12-19 23:51:31 ET, SHA-256 `7ea101c978df457f486513b77ce7644afe7bb8dbd3b9568b55323087bb64abb3`
- `seamless-test-3x3-v1.1.png` — 1440x228 RGB, 180,697 bytes, 2026-12-19 23:51:30 ET, SHA-256 `e8441414736942197a6552b0bdd56a7c1b97ea0eac7da961806a402f919f2f9e`
- `terrain.png` — 512x320 RGB, 219,284 bytes, 2026-12-19 23:53:32 ET, SHA-256 `92b5362cc475ecee7364a9460cc453a65cbd22323f76d57997009e2e493bccdf`
- `terrain.tsj` — text, 2,601 bytes, 2026-12-19 23:51:31 ET, SHA-256 `b509f3e6253eec3f7a6e42b156dd6c809f78fb5c1864e54730aa8e9b5f2b3c7c`
- `terrain.tsx` — text, 1,726 bytes, 2026-12-19 23:51:31 ET, SHA-256 `54b87cf265af6ec14e2992aca7beecc6ed0eeed6283449bbdc32df5c44c47d6f`
- `tiles-v1.1-contact-sheet.png` — 864x768 P, 244,988 bytes, 2026-12-19 23:53:32 ET, SHA-256 `d6a14d0577583849d472948e22da13a1fd75c3b5dd04f03693b9392735f9f93d`
- `water-animation-loop-v1.2.gif` — 960x192 GIF, 3 frames, 122,305 bytes, 2026-12-19 23:59:18 ET, SHA-256 `2f5cc78a876d91a56d06cb5b6bf2e1cb74b7393bca906823836101601be14488`
- `water-crop-v1-v1.1-v1.2.png` — 960x1096 RGB, 194,363 bytes, 2026-12-19 23:58:49 ET, SHA-256 `6967a69237734ef1643bf11742c10b7064f9bca2c6753882beeff0f55f3b5653`
- `water-seamless-3x3-v1.2.png` — 1250x452 RGB, 151,173 bytes, 2026-12-19 23:58:49 ET, SHA-256 `4211a0ba878e69be6e736160bcf9612dee2bea247014dcacafb9de3e4d9adaeb`
- `water.png` — 256x320 RGB, 118,612 bytes, 2026-12-19 23:58:42 ET, SHA-256 `f12827fa5222ff2616cfbaf8a126db3c789e9ded3f8502e10a0756d1ef7bd234`
- `water.tsj` — text, 1,678 bytes, 2026-12-19 23:51:31 ET, SHA-256 `25e772a835f460357474d6f4fd49dbc80e3ff8f97e2b1fba4007e513cb67a31c`
- `water.tsx` — text, 1,126 bytes, 2026-12-19 23:51:31 ET, SHA-256 `dcb43b16bfafb5856b4498866ff8149f6d135342555b322754a30d91d4e60383`
- `raw/raw-water-v11b.jpg` — 1024x1024 RGB, 215,650 bytes, 2026-12-19 23:45:28 ET, SHA-256 `8197c334e94d5ec7ecc7f924d7316ca5da31a00d1b625c3c824940dd34e00afc`
