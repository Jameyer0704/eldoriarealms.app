# Eldoria art provenance

MOD-B creature, prop, and item-icon models for the 2D world.

## Slice assets (this pass)

All slice creature and icon sheets below were modelled in Blender 4.5.18 LTS by script, then rendered with a fixed orthographic 3/4 camera, a three-band illustrated shader, and consistent lantern key / teal fill / wine rim lighting. Frames are downscaled with a plum outline and a light painted grain so they sit with the Rivervale cast. No third-party textures were used. No CC0 downloads were used.

| Asset | Provenance |
| --- | --- |
| `public/game/sprites/creatures/wolf.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_slice.py` (`art-src/blender/lib/creatures.py`) |
| `public/game/sprites/creatures/goblin.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_slice.py` (`art-src/blender/lib/creatures.py`) |
| `public/game/sprites/creatures/creatures-contact-sheet.png` | Contact sheet composited from the wolf and goblin idle frames |
| `public/game/sprites/icons/item-icons.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_icons.py` |
| `art-src/blender/models/creatures/wolf.blend` | Source scene saved by `art-src/blender/build_slice.py` |
| `art-src/blender/models/creatures/goblin.blend` | Source scene saved by `art-src/blender/build_slice.py` |
| `art-src/blender/models/icons/*.blend` | One source scene per slice icon, saved by `art-src/blender/build_icons.py` |
| `public/world/objects/v1/obj-door-wood.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-chest-oak.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-signpost.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-moored-boat.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-lantern-post.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/game/sprites/props/props-atlas.json` | Engine-neutral atlas for the slice prop registry |

Licence: procedurally generated. Rights held as original project work product. PG-13: clothed adult goblin, no gore on hurt/death.

## Pipeline

- Generator scripts: `art-src/blender/`
- Engine-neutral outputs: PNG sheets + atlas JSON
- Runtime registries: `lib/world2d/models/` (no Phaser imports)
- Phaser adapter only: `lib/world2d/models/phaser-adapter.ts`

## Planned after the slice PR

Eight-plus creatures, new Blender props (campfire, banner, foliage sway), and a 40+ icon atlas, using the same Blender pipeline.
