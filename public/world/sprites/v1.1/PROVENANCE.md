# Eldoria sprites-v1.1: Provenance Log

**Author:** Lyra Voss, Art & UI Director · **Date:** Dec 20, 2026  
**Status:** Local only; no git commit, push, or deploy; no installs; $0. AI-assisted provenance template. Not attorney review.  
**Rights:** **UNKNOWN.** Never claimed as original work. Adults 21+, PG-13, no third-party IP.  

## Origin

- Named NPCs (npc-gran-hesk, npc-prior-aldrin, npc-seraphine-dumont): AI-assisted. Generated with the assistant's built-in image generation tool on 2026-12-20 (turnaround + 4x4 walk sheet each, chroma-green background), then keyed, sliced, scaled and placed by script into 64x96 frames (256x384 walk, 256x96 idle), feet at bottom-center (y=93). Style references passed to the generator: sprites-v1 Mira/Doran turnarounds (Gran, Prior) and the repo portrait portrait-seraphine-dumont-neutral.webp (Seraphine).
- Scripted fixes on the named NPCs: the generator drew both side rows facing left and both idle profiles facing left, so the right-facing row and right idle are horizontal mirrors of the left ones. Front/back rows: frame 3 = lower-body mirror of frame 1 and frame 4 = lower-body mirror of frame 2 (alternating stride), same method as sprites-v1. Long skirts/robes hide most leg motion.
- walk-v2 sheets (player, mira, doran, selene): derived by script from sprites-v1 walk sheets, no new generation. Only rows down (0) and up (3) changed: frame 1 = frame 1 of v1 with the trailing leg lifted 5px and darkened (leading leg on one side), frame 3 = the same with the other leg trailing, frame 4 = v1 frame 2 shifted down 1px (passing bob). Side rows, ids, frame size and layout are unchanged from v1.
- Known limits: stride change is visible at 1x and subtle at 0.5 mobile scale; skirts/cloaks hide the legs on Mira (partly), Selene.

## Contents

- **doran-walk-v2.png** (256x384 RGBA, 89,176 bytes, SHA-256 d68699bd3b4af0f5740eecbe03b4a7e41fe25356a5974e039b4202b0442b6d0a)
- **mira-walk-v2.png** (256x384 RGBA, 88,224 bytes, SHA-256 945921718f1ed252d35f78229df56dd31dcece8ba4abd22c29e4c267d421def6)
- **named-npcs-walk-preview.gif** (440x440 P, 182,736 bytes, SHA-256 b12227924d5b0a6cb0dfb031d80d82791c342abbf563a090def05617f94d7463)
- **npc-gran-hesk-idle.png** (256x96 RGBA, 22,533 bytes, SHA-256 9f3b29e3332fff12b5ccfdfb36107d0e851f6416a5385d4628f46274e52c9764)
- **npc-gran-hesk-walk.png** (256x384 RGBA, 96,328 bytes, SHA-256 739f94493fe092a3620e976b30cec9d2ceec66320e1c46b1336af8caf8cf15cb)
- **npc-prior-aldrin-idle.png** (256x96 RGBA, 21,478 bytes, SHA-256 750398096b1f1a0727b83d2e5c9202a648914fc8dfa3e6bf072e4839991c088c)
- **npc-prior-aldrin-walk.png** (256x384 RGBA, 84,023 bytes, SHA-256 7c7447bba56523c80dae10bbc015770afc02252aaebfa689b206c5202607bf13)
- **npc-seraphine-dumont-idle.png** (256x96 RGBA, 23,166 bytes, SHA-256 0ee88fd5ade1cffb1d20a20ef362113a940a00b45dd1ba1fa91ca432de427546)
- **npc-seraphine-dumont-walk.png** (256x384 RGBA, 99,300 bytes, SHA-256 441e69fe75eef2231eb273645b4b80bb22ef5e93a83324aad64bd356657cbeca)
- **player-walk-v2.png** (256x384 RGBA, 64,038 bytes, SHA-256 49fb5930bc8e2ed8ccb4c46ab853581926782704245a454b4fa561d1293a1dc0)
- **selene-walk-v2.png** (256x384 RGBA, 98,262 bytes, SHA-256 5e2fe4cb60d725ccd16d168c773ffb35a3eb17e88653c84ef964a45a69e0409b)
- **sprites-v1.1-anims.json** (18,512 bytes, SHA-256 2f208072b51cf45348d8a910228814e7b42b307558e16c9177f1139f9ec341a6)
- **sprites-v1.1-contact-sheet.png** (1280x970 P, 249,982 bytes, SHA-256 6d152262ac7244bdbaf2cb8e5106ab648e1ea6fc6cb2ba6b3b8269c14a8ff873)
- **walk-v2-front-back-compare.gif** (584x240 P, 152,027 bytes, SHA-256 c3eb42b89c7c44276237b5bebb57971799cede837016d9155cff1d674c90ed17)

## Source raws and exact prompts

### raw/raw-npc-gran-hesk-turnaround.jpg
- **Size:** 1280x720 RGB, 263,732 bytes · **SHA-256:** b0ec8aa03f514f1937359b31f689c8899fee3daf12409f72b7f92168fd05ba52 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Character turnaround sheet of one adult woman, clearly a grown adult around 65 years old, an orchard keeper of Rivervale's Hesk Orchard for a top-down 3/4 view 2D RPG: four full-body views of the SAME character standing in a neutral pose, arranged left to right in one row with even spacing: facing the viewer (front), facing left in profile, facing right in profile, facing away (back). Adult proportions with head about one fifth of body height, tall and readable silhouette. She has silver-grey hair pinned in a neat bun under a russet headscarf, a kind weathered face, a moss-green wool dress with a cream apron, a brown shawl over her shoulders, and sturdy brown clogs. Same height, same outfit and same colors in all four views, feet aligned on the same baseline. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadow, no grid, no border, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-npc-gran-hesk-walk.jpg
- **Size:** 1024x1024 RGB, 266,682 bytes · **SHA-256:** 7e4f8bb3733d1ad0eb07ed99224bf8fc916197ff9414382d0f01475b8d0ce13a · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Walk cycle sprite sheet of the exact same adult woman orchard keeper with silver-grey hair under a russet headscarf, brown shawl, moss-green dress and cream apron from the reference, for a top-down 3/4 view 2D RPG. Row 1 (top): walking toward the viewer, front view. Row 2: walking toward the left, strict left-facing side profile. Row 3: walking toward the right, strict right-facing side profile (the opposite direction from row 2). Row 4 (bottom): walking away from the viewer, back view. In each row, four frames left to right: frame 1 wide stride with one leg forward, frame 2 passing pose with legs close together and body at its highest, frame 3 wide stride with the OTHER leg forward, frame 4 passing pose with the opposite leg swinging through. The forward leg must clearly alternate between frames. Arms swing naturally opposite the legs. Adult proportions, bold readable silhouette. Exactly 16 full-body figures in a 4 by 4 grid, evenly spaced in four rows and four columns, each figure identical in size, outfit and colors, feet of each row aligned on one horizontal baseline, clear green gaps between figures. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadows, no grid lines, no borders, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-npc-prior-aldrin-turnaround.jpg
- **Size:** 1280x720 RGB, 222,780 bytes · **SHA-256:** 32e0965d1f3fa595071530017f1aa4e0cd6a5d07e064777c6183f68731663bb7 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Character turnaround sheet of one adult man, clearly a grown adult around 60 years old, the prior of the Rivervale priory for a top-down 3/4 view 2D RPG: four full-body views of the SAME character standing in a neutral pose, arranged left to right in one row with even spacing: facing the viewer (front), facing left in profile, facing right in profile, facing away (back). Adult proportions with head about one fifth of body height, tall and readable silhouette. He has a shaved crown with short grey hair at the sides, a calm lined face, a long hooded slate-blue monastic robe with a cream rope belt, a small brass lantern-shaped pendant, and simple dark sandals over wrapped socks. Same height, same outfit and same colors in all four views, feet aligned on the same baseline. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadow, no grid, no border, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-npc-prior-aldrin-walk.jpg
- **Size:** 1024x1024 RGB, 247,869 bytes · **SHA-256:** df2d0adc74b9ed7caf7ea0860fa65ec826bde48bb6c51c8c267a9fda29c0b227 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Walk cycle sprite sheet of the exact same adult man prior with grey hair, slate-blue hooded monastic robe, cream rope belt and brass lantern pendant from the reference, for a top-down 3/4 view 2D RPG. Row 1 (top): walking toward the viewer, front view. Row 2: walking toward the left, strict left-facing side profile. Row 3: walking toward the right, strict right-facing side profile (the opposite direction from row 2). Row 4 (bottom): walking away from the viewer, back view. In each row, four frames left to right: frame 1 wide stride with one leg forward, frame 2 passing pose with legs close together and body at its highest, frame 3 wide stride with the OTHER leg forward, frame 4 passing pose with the opposite leg swinging through. The forward leg must clearly alternate between frames. Arms swing naturally opposite the legs. Adult proportions, bold readable silhouette. Exactly 16 full-body figures in a 4 by 4 grid, evenly spaced in four rows and four columns, each figure identical in size, outfit and colors, feet of each row aligned on one horizontal baseline, clear green gaps between figures. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadows, no grid lines, no borders, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-npc-seraphine-dumont-turnaround.jpg
- **Size:** 1280x720 RGB, 277,375 bytes · **SHA-256:** 2ff55df516617fb8ed7b38b9ca78cacbd16a7aca7ad2c64524e35c461fa2da8a · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Character turnaround sheet of one adult woman, clearly a grown adult around 28 years old, a queen's handmaiden from the royal court for a top-down 3/4 view 2D RPG: four full-body views of the SAME character standing in a neutral pose, arranged left to right in one row with even spacing: facing the viewer (front), facing left in profile, facing right in profile, facing away (back). Adult proportions with head about one fifth of body height, tall and readable silhouette. She has auburn hair in a braided updo held by a silver lace headband, a pale silver-grey long gown with fine embroidery, a sheer silver shawl, a fitted bodice with a modest neckline, and small silver slippers; a matching travelling cloak in dusty rose over one shoulder. Same height, same outfit and same colors in all four views, feet aligned on the same baseline. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadow, no grid, no border, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-npc-seraphine-dumont-walk.jpg
- **Size:** 1024x1024 RGB, 269,211 bytes · **SHA-256:** e3414a5f39056d7a6273867aa8e8d6059d8b4f2e42aaa0bf5bfffcddd4dd2948 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. Walk cycle sprite sheet of the exact same adult woman handmaiden with auburn braided updo and silver lace headband, pale silver-grey gown and dusty rose travelling cloak from the reference, for a top-down 3/4 view 2D RPG. Row 1 (top): walking toward the viewer, front view. Row 2: walking toward the left, strict left-facing side profile. Row 3: walking toward the right, strict right-facing side profile (the opposite direction from row 2). Row 4 (bottom): walking away from the viewer, back view. In each row, four frames left to right: frame 1 wide stride with one leg forward, frame 2 passing pose with legs close together and body at its highest, frame 3 wide stride with the OTHER leg forward, frame 4 passing pose with the opposite leg swinging through. The forward leg must clearly alternate between frames. Arms swing naturally opposite the legs. Adult proportions, bold readable silhouette. Exactly 16 full-body figures in a 4 by 4 grid, evenly spaced in four rows and four columns, each figure identical in size, outfit and colors, feet of each row aligned on one horizontal baseline, clear green gaps between figures. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground shadows, no grid lines, no borders, no text, no photorealism, no 3D render, no pixel art.

