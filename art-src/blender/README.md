# MOD-B Blender sprite pipeline

Headless Blender 4.5.18 scripts. Blender is a VM tool, not a repo dependency.

```bash
blender -b -noaudio -P art-src/blender/build_slice.py -- --out /tmp/modb-frames
node art-src/blender/composite_sheets.mjs --frames /tmp/modb-frames --dest public/game/sprites/creatures

blender -b -noaudio -P art-src/blender/build_icons.py
node art-src/blender/composite_icons.mjs --frames /tmp/modb-icons --dest public/game/sprites/icons
node art-src/blender/make_scale_sheet.mjs --dest /opt/cursor/artifacts
```

Creatures render at 192px with a three-band illustrated shader and pack to 96px frames, 4 columns, rows ordered by direction (`down`, `left`, `right`, `up`) then animation (`idle`, `move`, `attack`, `hurt`, `death`), 4 frames each. Origin is bottom-center. Display scale is 0.5 on the 32px logical grid. Icons render at 256px and pack to 64px atlas frames.
