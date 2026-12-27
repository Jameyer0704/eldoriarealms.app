"""Build and render the slice creature sheets: wolf and goblin.

Usage:
  blender -b -noaudio -P art-src/blender/build_slice.py -- --out /tmp/modb-frames --blend-dir art-src/blender/models/creatures
"""
from __future__ import annotations

import argparse
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from lib.creatures import BUILDERS  # noqa: E402
from lib.mesh import clear_scene  # noqa: E402
from lib.scene import (  # noqa: E402
    ANIMS,
    DIRECTION_YAW,
    DIRECTIONS,
    FRAMES_PER_ANIM,
    configure_render,
    render_still,
    setup_camera,
    setup_lights,
)

# Wolves read as blobs when facing the camera head-on. A 3/4 yaw keeps the
# body length visible while the sprite still faces down the screen.
# Up stays at 180 degrees so the tail and rump face the camera.
YAW_BIAS = {
    "wolf": {"down": 0.72, "left": 0.0, "right": 0.0, "up": 0.0},
}


def parse_args(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="/tmp/modb-frames")
    parser.add_argument("--blend-dir", default=os.path.join(ROOT, "models", "creatures"))
    parser.add_argument("--only", default="")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--direction", default="")
    parser.add_argument("--anim", default="")
    parser.add_argument("--samples", type=int, default=2)
    return parser.parse_args(argv)


def argv_after_ddash():
    if "--" in sys.argv:
        return sys.argv[sys.argv.index("--") + 1 :]
    return []


def render_creature(
    creature_id: str,
    out_dir: str,
    blend_dir: str,
    preview: bool,
    samples: int,
    direction: str = "",
    anim: str = "",
) -> None:
    builder, poser, ortho, target = BUILDERS[creature_id]
    clear_scene()
    scene = bpy.context.scene
    configure_render(scene, samples=samples)
    setup_camera(scene, ortho_scale=ortho, target=target)
    setup_lights(scene)
    parts = builder()
    os.makedirs(blend_dir, exist_ok=True)
    blend_path = os.path.join(blend_dir, f"{creature_id}.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    creature_out = os.path.join(out_dir, creature_id)
    os.makedirs(creature_out, exist_ok=True)
    directions = ("down",) if preview else DIRECTIONS
    anims = ("idle",) if preview else ANIMS
    frames = 1 if preview else FRAMES_PER_ANIM
    if direction:
        directions = (direction,)
    if anim:
        anims = (anim,)
    for direction in directions:
        base_yaw = DIRECTION_YAW[direction] + YAW_BIAS.get(creature_id, {}).get(direction, 0.0)
        for anim in anims:
            for frame in range(frames):
                poser(parts, anim, frame)
                parts["root"].rotation_euler.z = base_yaw
                path = os.path.join(creature_out, f"{direction}_{anim}_{frame}.png")
                render_still(path)
                print("RENDERED", creature_id, direction, anim, frame, path)


def main():
    args = parse_args(argv_after_ddash())
    ids = [args.only] if args.only else list(BUILDERS)
    for creature_id in ids:
        render_creature(
            creature_id,
            args.out,
            args.blend_dir,
            args.preview,
            args.samples,
            args.direction,
            args.anim,
        )


if __name__ == "__main__":
    main()
