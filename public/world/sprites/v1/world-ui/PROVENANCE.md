# Eldoria World UI (sprites-v1/world-ui): Provenance Log

**Author:** Lyra Voss, Art & UI Director · **Date:** Dec 20, 2026  
**Status:** Local only; no git commit, push, or deploy; no installs. AI-assisted provenance template. Not attorney review.  
**Rights:** **UNKNOWN.** Never claimed as original work.

## Origin

- No AI image generation was used for the world UI. Every icon was drawn procedurally with Python (Pillow/NumPy) by scripted vector shapes: rounded rectangles, ellipses, polygons, gradients, dark-plum (#2A1B33) outlines and soft gold glows, supersampled 4x and downscaled with Lanczos. There are no raw generated images and no prompts, so no C2PA applies.
- Palette follows the Rivervale baseline: lantern gold, wine-rose, river teal, cream, dark plum.

## Contents

- talk-bubble (available: three dots) and talk-bubble-done (check), 64x64.
- quest markers 48x64: available (gold !), in-progress (slate ?), turn-in (rose ?).
- selection-ring 96x64 ellipse with gold rim and diamond ticks, drawn under the feet.
- exit arrows 64x64 in up, right, down, left.
- world-ui-atlas.png + world-ui-atlas.json (Phaser atlas format) with anchor and hit-area data. Hit areas are at least 88x88 source px, which is 44x44 CSS px at 0.5 scale (32 CSS px tiles) and larger at 1x.
- Previews: world-ui-sheet-day-night.png and world-ui-preview.png (Harbor v1.2 with sprites, day and night, 1x and 0.5).

## Files

- exit-arrow-down.png — 64x64 RGBA, 4,322 bytes, 2026-12-20 00:11:33 ET, SHA-256 6d0891d46ab2e28b9f0ec5a92a4ed54841e645d20acb3dafc5b2b92d171da935
- exit-arrow-left.png — 64x64 RGBA, 4,270 bytes, 2026-12-20 00:11:33 ET, SHA-256 7c9bc9a1e86d05e21bdc56f6b4c2f207d8e0fd47e2aeba159cef84a3dbb80fc7
- exit-arrow-right.png — 64x64 RGBA, 4,214 bytes, 2026-12-20 00:11:33 ET, SHA-256 ffd88082bf222163e82be67dea6ba0703ff7d6fe480e0fab17c27d02d7b23734
- exit-arrow-up.png — 64x64 RGBA, 4,283 bytes, 2026-12-20 00:11:33 ET, SHA-256 b5722cb108c0d1f458c178a5b24121769f3bff3a4f1c65c50d42460248db7d23
- quest-marker-available.png — 48x64 RGBA, 5,007 bytes, 2026-12-20 00:11:33 ET, SHA-256 25194ecec1a948f84f2f1ccbf2d83bfbfa0196f8ac8b20af62b4c38f1b5d5d7d
- quest-marker-in-progress.png — 48x64 RGBA, 5,349 bytes, 2026-12-20 00:11:33 ET, SHA-256 1356394242c259c3861e307567d5c1c8bc9186b0285a5ace4f34505041ebb37d
- quest-marker-turn-in.png — 48x64 RGBA, 5,357 bytes, 2026-12-20 00:11:33 ET, SHA-256 5e182ebbb0901e28442e8f55b64418b0e1ece494bb29250ded2ffc99f1146de0
- selection-ring.png — 96x64 RGBA, 11,481 bytes, 2026-12-20 00:11:33 ET, SHA-256 d14943a907715d4c700cf76e185605b590098454e5876519e312358a6e793dfc
- talk-bubble-done.png — 64x64 RGBA, 5,880 bytes, 2026-12-20 00:11:33 ET, SHA-256 2f14243ee02943a6929d32db3e154da9a2e9489d6e7b295964a3476ee95da318
- talk-bubble.png — 64x64 RGBA, 5,699 bytes, 2026-12-20 00:11:33 ET, SHA-256 2695adb3c2948cb5637eb217cf788e666cd8481fd4974d4a2f94e870bab0b24a
- world-ui-atlas.json — text, 5,953 bytes, 2026-12-20 00:11:33 ET, SHA-256 c3da9dcae0a65ccd629b60e39c2112c1ba0ebc99e7c7e6b508eb859837bfc894
- world-ui-atlas.png — 512x140 RGBA, 52,752 bytes, 2026-12-20 00:11:33 ET, SHA-256 584c6033350a0ace16531e2623dfc3216803c7ce88efcb02f93d9c32b83f6954
- world-ui-preview.png — 1040x952 P, 173,495 bytes, 2026-12-20 00:11:34 ET, SHA-256 62a23cb78dd81da10b1cbc18333bb9494a84ca39d37b3f9cf09a558c2bbac7a2
- world-ui-sheet-day-night.png — 744x160 RGB, 77,073 bytes, 2026-12-20 00:11:34 ET, SHA-256 f6d0b8e8905062535133f84eafdfbe1b3f67e3aaf9638e442c622c6ad787e425

Over 250 KB: 0
