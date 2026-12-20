# Eldoria tiles-v1.3 (Rivervale additions): Provenance Log

**Author:** Lyra Voss, Art & UI Director · **Date:** Dec 20, 2026  
**Status:** Local only; no git commit, push, or deploy; no installs; $0. AI-assisted provenance template. Not attorney review.  
**Rights:** **UNKNOWN.** Never claimed as original work. Adults 21+, PG-13, no third-party IP.  

## Origin

- Base sheets copied byte-for-byte from tiles-v1.2 (terrain, water, buildings, props, interiors, decals, plus .tsj/.tsx). All existing tile ids and positions are unchanged.
- Rivervale additions are AI-assisted: three raws generated with the assistant's built-in image generation tool on 2026-12-20, using tiles-v1.2 props/terrain/buildings as style references, then keyed/cut, scaled and packed by script.
- props.png: v1.2 props (ids 0-31) unchanged on top; two rows appended (ids 32-47): bridge rail corner/rail, bridge lantern, toll slate, west stair, carriage, tally sticks, river barge, coin tray, bargeman stall, bank reeds; ids 38 and 42 are empty.
- terrain.png stays the unchanged v1.2 file; the 8 new Rivervale ground tiles are in terrain-rivervale-append.png (local ids 0-7 = terrain ids 40-47 if merged): bridge stone x4, bank mud x2, orchard grass lane, dawn meadow.
- buildings.png stays the unchanged v1.2 file; the four Rivervale facades (Tarnished Flagon, Priory, toll house + bridge, orchard press shed), each a 4x4-tile stamp, are in buildings-rivervale-append-1.png (Flagon, Priory) and -2.png (toll house, press shed).
- Why split: a single appended terrain.png or buildings.png came out over 250 KB (285 KB and 473 KB). Splitting keeps every delivered file under 250 KB and keeps all v1.2 pixels identical.
- The appended art is palette-quantized (256 colours, alpha kept) to fit the size limit.

## Contents

- **buildings-rivervale-append-1.png** (512x256 RGBA, 120,862 bytes, SHA-256 13a485c0f3db4d5370a70d2570f59f2e43c320b4a5b01a84d217b133a776168f)
- **buildings-rivervale-append-1.tsj** (2,646 bytes, SHA-256 da5e20a55ef5be0d1c2f0c1f71a491c8356c5a1f90d5b456c5db023c9000d9a9)
- **buildings-rivervale-append-1.tsx** (1,743 bytes, SHA-256 7b179242e10a853c11d7e34f3234115fd2ce61019db8d142c73450eb00feb78f)
- **buildings-rivervale-append-2.png** (512x256 RGBA, 109,365 bytes, SHA-256 a87995b00b4276a7b648f1812db7746f17f1bc552f0249713423eafb92ec4323)
- **buildings-rivervale-append-2.tsj** (2,694 bytes, SHA-256 c5ef5c4b6531a03c135bfd82002224554b66356b9ad0260417599ba129810491)
- **buildings-rivervale-append-2.tsx** (1,791 bytes, SHA-256 8cc9d41c9a4c566a79d80d47f8096087dd630ea3c0d29ed323401089ac550fb2)
- **buildings.png** (512x320 RGBA, 243,625 bytes, SHA-256 22a65a5bd5fad24bc1df9bac301305840c650767d7ee9fe16c7944e63f13059b)
- **buildings.tsj** (2,718 bytes, SHA-256 daa915c91c34a0de611f990b27abdf17a0440abcbb86bcc88ea322ec47819059)
- **buildings.tsx** (1,843 bytes, SHA-256 8a08b5c5e414eed8f44377de39154af9456c88c4456885a5cf67fff4419dbb8a)
- **decals.png** (512x256 RGBA, 80,104 bytes, SHA-256 54fa6f1f1ccfc28944e07c6a81cf27219024abb792676b844a1d8819487768b5)
- **decals.tsj** (2,265 bytes, SHA-256 2ccc3665656ff8182f3a45c5b1ce149df4d17f7ff3c7b47e66d5c5a78fa95c9c)
- **decals.tsx** (1,558 bytes, SHA-256 05bb13cbfbeb0325ceccbcdbec8e46d532e312a492cfe6d00eb229e78ffed8e4)
- **interiors.png** (256x192 RGB, 70,725 bytes, SHA-256 74ace0cae065fc5778ff511708de1724e96d4886cf954a3bfc5fdad251b717fa)
- **interiors.tsj** (1,025 bytes, SHA-256 84dbfe8fb1ca2d9a8c2bb6cdd7229fbf2ab3d554934ef335998b3b619fd80dd2)
- **interiors.tsx** (738 bytes, SHA-256 192467c641fd99713b2b8287a86c7aeab201b14e248a1226f084a93d394384aa)
- **props.png** (512x384 RGBA, 238,240 bytes, SHA-256 d1d95e94b19101df9c6886d4d3cbb540571715eb6f210d0ef1eeea1839195f10)
- **props.tsj** (3,855 bytes, SHA-256 e7709ea65cc0afb0e6e29eac7508c07e8940c78c2a38e47c2a985ebac5fbd792)
- **props.tsx** (2,583 bytes, SHA-256 07348de5649d57372076f8d61906a46405a8d522052454047ea3c0a5fed6e3a3)
- **terrain-rivervale-append.png** (512x64 RGBA, 70,124 bytes, SHA-256 4daa61cec852fbc8a94e86c9a27f6065ea955ad18e42924fc2734d61759fd491)
- **terrain-rivervale-append.tsj** (1,077 bytes, SHA-256 def6ad95d751feb846bce08f1d771a3f066a89fca4d675673ce6065fa37ad4ad)
- **terrain-rivervale-append.tsx** (586 bytes, SHA-256 482a995a2016fad79981b03256eb0d0fbfa8648c6d26d3331c2745cf633828d1)
- **terrain.png** (512x320 RGB, 219,284 bytes, SHA-256 92b5362cc475ecee7364a9460cc453a65cbd22323f76d57997009e2e493bccdf)
- **terrain.tsj** (2,601 bytes, SHA-256 b509f3e6253eec3f7a6e42b156dd6c809f78fb5c1864e54730aa8e9b5f2b3c7c)
- **terrain.tsx** (1,726 bytes, SHA-256 54b87cf265af6ec14e2992aca7beecc6ed0eeed6283449bbdc32df5c44c47d6f)
- **tiles-v1.3-rivervale-preview.png** (1046x386 P, 87,274 bytes, SHA-256 9e5690a0e733450729c550b2c7bed09c860ba7d578370cf9c6b3e3ca6e2acba4)
- **water.png** (256x320 RGB, 118,612 bytes, SHA-256 f12827fa5222ff2616cfbaf8a126db3c789e9ded3f8502e10a0756d1ef7bd234)
- **water.tsj** (1,678 bytes, SHA-256 25e772a835f460357474d6f4fd49dbc80e3ff8f97e2b1fba4007e513cb67a31c)
- **water.tsx** (1,126 bytes, SHA-256 dcb43b16bfafb5856b4498866ff8149f6d135342555b322754a30d91d4e60383)

## Source raws and exact prompts

### raw/raw-rivervale-buildings.jpg
- **Size:** 1024x1024 RGB, 366,707 bytes · **SHA-256:** 9ca7f3c1d5b898f52f2dd50de3b7cbbd8b0b0bf2d3ab408031de8ec38eb433a0 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. top-down 3/4 RPG game asset, consistent top-left light with short soft bottom-right shadow, crisp dark-plum outlines. A sprite sheet of four separate Rivervale building exteriors seen from a top-down 3/4 angle, arranged in a 2 by 2 grid with clear gaps, each building fully visible and not touching the others: top-left: the Tarnished Flagon, a two-storey riverside tavern of weathered timber and cream plaster with a wine-red tiled roof, a hanging wooden tankard sign with no letters, warm lit windows and a wooden door; top-right: the Rivervale Priory, a modest stone chapel with a steep slate roof, a small bell cote, an arched wooden door and a low stone cloister wall attached to one side; bottom-left: a small stone toll house on a bridge, square, with a slate roof, a round window and a wooden door with a lantern beside it; bottom-right: an orchard cider press shed, an open-sided timber shed with a mossy shingle roof, showing a large wooden screw cider press and stacked apple crates inside. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground plane, no grid, no border, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-rivervale-props.jpg
- **Size:** 1152x864 RGB, 330,624 bytes · **SHA-256:** 5517a8fb1d10f24f6deeeb46f4a62a1bf0800e48a2f71f68b0883489647095d6 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. top-down 3/4 RPG game asset, consistent top-left light with short soft bottom-right shadow, crisp dark-plum outlines. A sprite sheet of separate Rivervale top-down props for a tile-based map, arranged in a neat grid of 4 columns and 3 rows with clear gaps, each object fully visible and not touching the others: (1) a stone bridge parapet rail segment running left to right, weathered grey-tan bridge stone with a rounded cap; (2) a stone bridge parapet rail segment running top to bottom; (3) a stone bridge parapet corner piece; (4) a tall iron bridge lantern post with a glowing warm lantern; (5) a wooden toll slate board on a post with chalk tally marks but no readable letters; (6) a small brass coin tray on a wooden stand; (7) a short flight of worn stone stairs going down to the river, seen from above; (8) a tied bundle of wooden tally sticks with a twine band; (9) a small wooden river barge moored, seen from above, with a coil of rope; (10) an elegant dark lacquered carriage with wine-red panels, gold trim and two large spoked wheels, seen from a top-down 3/4 angle, no horses; (11) a cluster of tall riverbank reeds with cattails; (12) a small wooden bargeman market stall with a canvas awning and baskets of apples. Isolated on a perfectly flat uniform solid bright chroma green background (#00FF00), no ground, no grid lines, no borders, no text, no photorealism, no 3D render, no pixel art.


### raw/raw-rivervale-terrain.jpg
- **Size:** 1024x1024 RGB, 484,525 bytes · **SHA-256:** c3cbe580178799463a3194bac0fd624686cdc6e326a561cdb863eb47681417d5 · **C2PA:** present
- **Generator:** the assistant's built-in image generation tool
- **Exact prompt:** 

> premium fantasy-romance painterly cartoon game art, Rivervale visual baseline, rich midnight-navy and cool river-teal shadows with warm lantern gold and wine-rose accents, clean confident dark-plum (#2A1B33) outlines, consistent directional lighting from the top-left, polished high-budget 2D RPG aesthetic, PG-13, no text, no letters, no watermark, no frame. top-down 3/4 RPG game tileset, consistent top-left light. A tileset sheet of square tiles laid out edge to edge in a grid of 4 columns and 4 rows, each tile filling its cell completely, for a top-down tile map: row 1: four variations of large weathered bridge flagstones, grey-tan cut stone blocks with soft mortar lines and slight wear, seamless and tileable; row 2: bridge flagstone edge tiles where the stone meets open space, one with a low stone curb along the top edge, one along the bottom edge, one along the left edge, one along the right edge; row 3: four variations of riverbank mud, damp brown silt with small pebbles and wet sheen, seamless; row 4: orchard grass lane tiles, soft green grass with a worn dirt track, and a patch of wildflower dawn meadow with pale blossoms. Painterly texture, no objects, no characters, no grid lines drawn on top, no borders, no text, no photorealism, no 3D render, no pixel art.

