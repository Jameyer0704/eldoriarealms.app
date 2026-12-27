"""Render slice item icons as illustrated Blender models."""
from __future__ import annotations

import json
import math
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from lib.mesh import (  # noqa: E402
    clear_scene,
    cone,
    cube,
    cylinder,
    empty,
    illustrated_material,
    look_at,
    parent_local,
    sphere,
    torus,
)
from lib.palette import BRASS, CREAM, IRON, LANTERN, LEATHER, NAVY, TEAL, WINE, WOOD, WOOD_DARK  # noqa: E402
from lib.scene import configure_render, render_still, setup_lights  # noqa: E402

OUT = os.environ.get("ICON_FRAMES", "/tmp/modb-icons")


def setup_icon_camera(scene, ortho_scale=1.18, target=(0.0, 0.0, 0.40)):
    """Near-front orthographic camera so inventory icons stay readable at 64px."""
    cam_data = bpy.data.cameras.new("icon_cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.05
    cam_data.clip_end = 40.0
    cam = bpy.data.objects.new("icon_cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (0.42, -4.4, 1.05)
    look_at(cam, target)
    scene.camera = cam
    return cam


def reset_icon_scene():
    clear_scene()
    scene = bpy.context.scene
    configure_render(scene, width=256, height=256, samples=1)
    setup_icon_camera(scene, ortho_scale=1.08)
    setup_lights(scene)


def steel():
    return illustrated_material("icon_steel", (0.62, 0.66, 0.72), shadow=(0.24, 0.28, 0.36), highlight=(0.90, 0.92, 0.94))


def gold():
    return illustrated_material("icon_gold", BRASS, shadow=(0.40, 0.24, 0.08), highlight=(0.98, 0.82, 0.40), emission_strength=0.08)


def leather():
    return illustrated_material("icon_leather", LEATHER, shadow=(0.16, 0.09, 0.06), highlight=(0.62, 0.38, 0.22))


def wood():
    return illustrated_material("icon_wood", WOOD, shadow=(0.20, 0.12, 0.06), highlight=(0.70, 0.46, 0.26))


def place(root, location=(0.0, 0.0, 0.40), rotation=(0.0, 0.0, 0.0)):
    root.location = location
    root.rotation_euler = rotation
    return root


def curve_tube(name, points, radius, mat, parent=None):
    """Smooth tapered limb. Bead stacks read as broken geometry at 64px."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    curve.fill_mode = "FULL"
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for bezier, co in zip(spline.bezier_points, points):
        bezier.co = co
        bezier.handle_left_type = "AUTO"
        bezier.handle_right_type = "AUTO"
        bezier.radius = 1.0
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.view_layer.objects.active
    mesh_obj.name = name
    if mesh_obj.data.materials:
        mesh_obj.data.materials[0] = mat
    else:
        mesh_obj.data.materials.append(mat)
    for poly in mesh_obj.data.polygons:
        poly.use_smooth = True
    if parent is not None:
        parent_local(mesh_obj, parent)
    return mesh_obj


def icon_sword():
    blade, brass, grip = steel(), gold(), leather()
    root = empty("sword")
    cube("blade", (0.0, 0.0, 0.16), (0.072, 0.026, 0.50), blade, parent=root)
    cube("fuller", (0.0, -0.015, 0.16), (0.016, 0.01, 0.36), illustrated_material("icon_fuller", (0.42, 0.46, 0.52), shadow=(0.18, 0.20, 0.26), highlight=(0.70, 0.74, 0.78)), parent=root)
    cone("tip", (0.0, 0.0, 0.46), 0.044, 0.14, blade, parent=root, vertices=4)
    cube("guard", (0.0, 0.0, -0.12), (0.32, 0.055, 0.045), brass, parent=root)
    sphere("guard_l", (-0.16, 0.0, -0.12), (0.035, 0.03, 0.03), brass, parent=root, segments=10)
    sphere("guard_r", (0.16, 0.0, -0.12), (0.035, 0.03, 0.03), brass, parent=root, segments=10)
    cylinder("hilt", (0.0, 0.0, -0.26), 0.034, 0.22, grip, parent=root)
    sphere("pommel", (0.0, 0.0, -0.40), (0.048, 0.048, 0.048), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (0.0, math.radians(-36), 0.0))


def icon_dagger():
    blade, brass, grip = steel(), gold(), leather()
    root = empty("dagger")
    cube("blade", (0.0, 0.0, 0.16), (0.055, 0.022, 0.40), blade, parent=root)
    cone("tip", (0.0, 0.0, 0.40), 0.034, 0.12, blade, parent=root, vertices=4)
    cube("guard", (0.0, 0.0, -0.06), (0.20, 0.042, 0.034), brass, parent=root)
    cylinder("hilt", (0.0, 0.0, -0.18), 0.028, 0.16, grip, parent=root)
    sphere("pommel", (0.0, 0.0, -0.28), (0.036, 0.036, 0.036), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (0.0, math.radians(-40), 0.0))


def icon_bow():
    limb = wood()
    wrap = leather()
    string = illustrated_material("icon_string", CREAM, shadow=(0.55, 0.48, 0.36), highlight=(0.96, 0.92, 0.80))
    root = empty("bow")
    # One curved limb and a straight string: a readable D, not a ring or a bead chain.
    curve_tube(
        "limb",
        (
            (0.12, 0.0, 0.36),
            (-0.02, 0.0, 0.28),
            (-0.16, 0.0, 0.14),
            (-0.20, 0.0, 0.0),
            (-0.16, 0.0, -0.14),
            (-0.02, 0.0, -0.28),
            (0.12, 0.0, -0.36),
        ),
        0.026,
        limb,
        parent=root,
    )
    cube("grip", (-0.18, 0.0, 0.0), (0.05, 0.042, 0.14), wrap, parent=root)
    cylinder("string", (0.12, 0.0, 0.0), 0.007, 0.72, string, parent=root)
    sphere("nock_t", (0.12, 0.0, 0.36), (0.030, 0.024, 0.030), wrap, parent=root, segments=8)
    sphere("nock_b", (0.12, 0.0, -0.36), (0.030, 0.024, 0.030), wrap, parent=root, segments=8)
    place(root, (0.02, 0.0, 0.42), (0.0, 0.0, math.radians(-10)))


def icon_staff():
    shaft = wood()
    gem = illustrated_material("icon_gem", (0.18, 0.62, 0.58), shadow=(0.06, 0.24, 0.26), highlight=(0.55, 0.90, 0.82), emission_strength=0.55)
    root = empty("staff")
    cylinder("shaft", (0.0, 0.0, -0.04), 0.032, 0.70, shaft, parent=root)
    torus("collar", (0.0, 0.0, 0.28), 0.05, 0.014, gold(), parent=root, rotation=(math.radians(90), 0.0, 0.0))
    sphere("gem", (0.0, 0.0, 0.40), (0.085, 0.085, 0.10), gem, parent=root)
    cube("band", (0.0, 0.0, -0.18), (0.05, 0.05, 0.06), leather(), parent=root)
    place(root, (0.0, 0.0, 0.36), (0.0, math.radians(-16), 0.0))


def icon_vest():
    hide = leather()
    hide_dark = illustrated_material("icon_hide_dark", (0.24, 0.14, 0.09), shadow=(0.10, 0.06, 0.04), highlight=(0.42, 0.26, 0.16))
    shirt = illustrated_material("icon_shirt", CREAM, shadow=(0.42, 0.34, 0.24), highlight=(0.92, 0.84, 0.68))
    brass = gold()
    belt = illustrated_material("icon_belt", WOOD_DARK, shadow=(0.10, 0.06, 0.04), highlight=(0.38, 0.24, 0.14))
    root = empty("vest")
    cube("body", (0.0, 0.0, -0.04), (0.34, 0.12, 0.40), hide, parent=root)
    cube("hem", (0.0, 0.0, -0.24), (0.36, 0.13, 0.06), hide_dark, parent=root)
    sphere("shoulder_l", (-0.18, 0.0, 0.16), (0.09, 0.07, 0.07), hide, parent=root, segments=12)
    sphere("shoulder_r", (0.18, 0.0, 0.16), (0.09, 0.07, 0.07), hide, parent=root, segments=12)
    cube("collar", (0.0, -0.02, 0.18), (0.16, 0.05, 0.07), shirt, parent=root)
    cube("lapel_l", (-0.06, -0.07, 0.04), (0.07, 0.025, 0.26), hide_dark, parent=root, rotation=(0.0, 0.0, math.radians(8)))
    cube("lapel_r", (0.06, -0.07, 0.04), (0.07, 0.025, 0.26), hide_dark, parent=root, rotation=(0.0, 0.0, math.radians(-8)))
    cube("opening", (0.0, -0.075, 0.02), (0.035, 0.016, 0.24), shirt, parent=root)
    cube("belt", (0.0, -0.02, -0.14), (0.38, 0.08, 0.05), belt, parent=root)
    cube("buckle", (0.0, -0.07, -0.14), (0.06, 0.025, 0.045), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (math.radians(4), 0.0, math.radians(-8)))


def icon_shield():
    iron, brass = steel(), gold()
    root = empty("shield")
    cylinder("face", (0.0, 0.0, 0.0), 0.32, 0.055, iron, parent=root, rotation=(math.radians(90), 0.0, 0.0), vertices=24)
    torus("rim", (0.0, -0.02, 0.0), 0.32, 0.028, brass, parent=root, rotation=(math.radians(90), 0.0, 0.0))
    sphere("boss", (0.0, -0.06, 0.0), (0.09, 0.045, 0.09), brass, parent=root)
    cube("band", (0.0, -0.04, 0.0), (0.50, 0.02, 0.055), brass, parent=root)
    cube("band_v", (0.0, -0.035, 0.0), (0.055, 0.02, 0.50), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (math.radians(8), 0.0, math.radians(-12)))


def icon_potion(color, name):
    glass = illustrated_material(
        f"{name}_glass",
        (0.62, 0.74, 0.78),
        shadow=(0.28, 0.38, 0.44),
        highlight=(0.88, 0.94, 0.96),
        alpha=0.16,
    )
    liquid = illustrated_material(
        f"{name}_liquid",
        color,
        shadow=tuple(c * 0.38 for c in color),
        highlight=tuple(min(1.0, c * 1.12 + 0.06) for c in color),
        emission_strength=0.06,
    )
    cork = wood()
    root = empty(name)
    cylinder("liquid", (0.0, 0.0, -0.07), 0.132, 0.26, liquid, parent=root, vertices=16)
    sphere("meniscus", (0.0, 0.0, 0.06), (0.13, 0.13, 0.03), liquid, parent=root, segments=14)
    cylinder("bottle", (0.0, 0.0, -0.02), 0.168, 0.40, glass, parent=root, vertices=16)
    cylinder("neck", (0.0, 0.0, 0.24), 0.058, 0.12, glass, parent=root, vertices=12)
    cylinder("cork", (0.0, 0.0, 0.34), 0.05, 0.08, cork, parent=root, vertices=10)
    sphere(
        "shine",
        (-0.07, -0.13, 0.04),
        (0.022, 0.012, 0.06),
        illustrated_material(f"{name}_shine", (0.95, 0.97, 0.98), shadow=(0.72, 0.78, 0.82), highlight=(1, 1, 1)),
        parent=root,
    )
    place(root, (0.0, 0.0, 0.38))


def icon_key():
    brass = gold()
    root = empty("key")
    torus("ring", (0.0, 0.0, 0.28), 0.12, 0.030, brass, parent=root, rotation=(math.radians(90), 0.0, 0.0))
    cube("shaft", (0.0, 0.0, -0.04), (0.048, 0.036, 0.46), brass, parent=root)
    cube("bit", (0.09, 0.0, -0.22), (0.14, 0.036, 0.055), brass, parent=root)
    cube("bit2", (0.07, 0.0, -0.12), (0.10, 0.036, 0.042), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (0.0, 0.0, math.radians(-18)))


def icon_letter():
    paper = illustrated_material("icon_paper", CREAM, shadow=(0.55, 0.46, 0.34), highlight=(0.97, 0.92, 0.78))
    wax = illustrated_material("icon_wax", WINE, shadow=(0.28, 0.08, 0.10), highlight=(0.78, 0.32, 0.34))
    root = empty("letter")
    cube("page", (0.0, 0.0, 0.0), (0.50, 0.04, 0.58), paper, parent=root)
    cube("flap", (0.0, -0.012, 0.16), (0.42, 0.03, 0.16), illustrated_material("icon_flap", (0.80, 0.70, 0.54), shadow=(0.44, 0.36, 0.26), highlight=(0.92, 0.82, 0.64)), parent=root)
    sphere("seal", (0.0, -0.04, 0.0), (0.075, 0.028, 0.075), wax, parent=root)
    place(root, (0.0, 0.0, 0.40), (math.radians(6), 0.0, math.radians(-8)))


def icon_chart():
    paper = illustrated_material("icon_chart", (0.86, 0.74, 0.50), shadow=(0.46, 0.32, 0.18), highlight=(0.96, 0.86, 0.62))
    ink = illustrated_material("icon_chart_ink", (0.22, 0.14, 0.28), shadow=(0.10, 0.06, 0.12), highlight=(0.40, 0.26, 0.38))
    star = gold()
    root = empty("chart")
    cube("chart", (0.0, 0.0, 0.0), (0.70, 0.028, 0.54), paper, parent=root)
    cube("chart_edge", (0.0, 0.012, 0.0), (0.74, 0.016, 0.58), ink, parent=root)
    cube("roll", (0.30, -0.01, 0.0), (0.08, 0.05, 0.56), paper, parent=root)
    stars = ((-0.18, 0.14), (0.02, 0.02), (0.18, 0.16), (-0.08, -0.14), (0.16, -0.10))
    for i, (x, z) in enumerate(stars):
        sphere(f"star{i}", (x, -0.03, z), (0.034, 0.014, 0.034), star, parent=root, segments=8)
        cone(f"starpt{i}", (x, -0.03, z + 0.03), 0.016, 0.03, star, parent=root, vertices=5)
    links = ((-0.08, 0.08, 0.24, 28), (0.10, 0.09, 0.22, -32), (-0.03, -0.06, 0.22, 62), (0.04, -0.12, 0.24, -8))
    for i, (x, z, length, deg) in enumerate(links):
        cube(f"line{i}", (x, -0.028, z), (length, 0.01, 0.014), ink, parent=root, rotation=(0.0, 0.0, math.radians(deg)))
    place(root, (0.0, 0.0, 0.40), (math.radians(10), 0.0, math.radians(8)))


def icon_lantern():
    iron = illustrated_material("icon_iron", (0.22, 0.23, 0.26), shadow=(0.08, 0.08, 0.10), highlight=(0.48, 0.46, 0.42))
    brass = gold()
    glow = illustrated_material("icon_glow", LANTERN, shadow=(0.72, 0.40, 0.08), highlight=(1.0, 0.90, 0.48), emission_strength=2.4)
    glass = illustrated_material(
        "icon_lantern_glass",
        (0.86, 0.62, 0.28),
        shadow=(0.48, 0.28, 0.08),
        highlight=(1.0, 0.84, 0.42),
        alpha=0.22,
        emission_strength=0.35,
    )
    root = empty("lantern")
    cube("base", (0.0, 0.0, -0.22), (0.30, 0.30, 0.05), iron, parent=root)
    cube("base_rim", (0.0, 0.0, -0.19), (0.32, 0.32, 0.02), brass, parent=root)
    cube("cap", (0.0, 0.0, 0.16), (0.28, 0.28, 0.045), iron, parent=root)
    cube("cap_rim", (0.0, 0.0, 0.13), (0.30, 0.30, 0.02), brass, parent=root)
    for i, (x, y) in enumerate(((-0.11, -0.11), (0.11, -0.11), (-0.11, 0.11), (0.11, 0.11))):
        cube(f"post{i}", (x, y, -0.03), (0.032, 0.032, 0.32), iron, parent=root)
    cube("pane", (0.0, -0.125, -0.03), (0.18, 0.016, 0.26), glass, parent=root)
    cube("pane_side", (0.125, 0.0, -0.03), (0.016, 0.18, 0.26), glass, parent=root)
    sphere("flame", (0.0, -0.01, -0.02), (0.075, 0.075, 0.11), glow, parent=root)
    sphere("flame_core", (0.0, -0.02, 0.0), (0.035, 0.035, 0.055), illustrated_material("icon_flame_core", (1.0, 0.92, 0.62), shadow=(0.92, 0.70, 0.28), highlight=(1.0, 0.98, 0.86), emission_strength=2.8), parent=root)
    torus("handle", (0.0, 0.0, 0.28), 0.075, 0.014, brass, parent=root, rotation=(math.radians(90), 0.0, 0.0))
    place(root, (0.0, 0.0, 0.40), (0.0, 0.0, math.radians(-16)))


def icon_ring():
    brass = gold()
    gem = illustrated_material("icon_ring_gem", WINE, shadow=(0.28, 0.08, 0.10), highlight=(0.86, 0.38, 0.40), emission_strength=0.22)
    root = empty("ring")
    torus("ring", (0.0, 0.0, -0.04), 0.20, 0.042, brass, parent=root, rotation=(math.radians(72), math.radians(10), 0.0))
    sphere("gem", (0.0, -0.18, 0.14), (0.07, 0.042, 0.07), gem, parent=root)
    sphere("gem_hi", (-0.02, -0.21, 0.17), (0.022, 0.012, 0.022), illustrated_material("icon_ring_hi", (1.0, 0.86, 0.82), shadow=(0.8, 0.5, 0.48), highlight=(1, 1, 1)), parent=root, segments=8)
    place(root, (0.0, 0.0, 0.40))


def icon_comb():
    pearl = illustrated_material("icon_pearl", (0.88, 0.80, 0.74), shadow=(0.52, 0.42, 0.38), highlight=(0.99, 0.94, 0.88))
    rose = illustrated_material("icon_rose", WINE, shadow=(0.30, 0.10, 0.12), highlight=(0.78, 0.34, 0.36))
    leaf = illustrated_material("icon_leaf", TEAL, shadow=(0.08, 0.22, 0.20), highlight=(0.36, 0.56, 0.46))
    root = empty("comb")
    cube("spine", (0.0, 0.0, 0.12), (0.50, 0.05, 0.09), pearl, parent=root)
    curve_tube(
        "spine_curve",
        ((-0.24, 0.0, 0.10), (0.0, 0.0, 0.16), (0.24, 0.0, 0.10)),
        0.028,
        pearl,
        parent=root,
    )
    for i, x in enumerate((-0.18, -0.09, 0.0, 0.09, 0.18)):
        cube(f"tooth{i}", (x, 0.0, -0.10), (0.028, 0.026, 0.30), pearl, parent=root)
    sphere("blossom", (0.18, -0.035, 0.22), (0.075, 0.042, 0.075), rose, parent=root)
    sphere("blossom_b", (0.08, -0.03, 0.24), (0.05, 0.03, 0.05), rose, parent=root)
    sphere("leaf", (0.02, -0.025, 0.20), (0.055, 0.022, 0.03), leaf, parent=root)
    place(root, (0.0, 0.0, 0.40), (0.0, 0.0, math.radians(-12)))


def icon_moonpetal():
    petal = illustrated_material("icon_petal", (0.46, 0.52, 0.84), shadow=(0.20, 0.24, 0.50), highlight=(0.70, 0.76, 0.94), emission_strength=0.04)
    heart = gold()
    stem = illustrated_material("icon_stem", (0.22, 0.40, 0.28), shadow=(0.10, 0.18, 0.14), highlight=(0.38, 0.56, 0.38))
    root = empty("moonpetal")
    for i, ang in enumerate((90, 162, 234, 306, 18)):
        rad = math.radians(ang)
        sphere(
            f"petal{i}",
            (math.cos(rad) * 0.17, -0.01, 0.10 + math.sin(rad) * 0.15),
            (0.15, 0.028, 0.058),
            petal,
            parent=root,
        )
    sphere("heart", (0.0, -0.035, 0.10), (0.065, 0.034, 0.065), heart, parent=root)
    cylinder("stem", (0.0, 0.0, -0.24), 0.02, 0.36, stem, parent=root)
    sphere("leaf", (0.11, 0.0, -0.16), (0.10, 0.024, 0.038), stem, parent=root)
    sphere("leaf_b", (-0.09, 0.0, -0.08), (0.08, 0.02, 0.03), stem, parent=root)
    place(root, (0.0, 0.0, 0.42), (0.0, 0.0, math.radians(-6)))


def icon_unknown():
    cloth = illustrated_material("icon_navy", NAVY, shadow=(0.05, 0.07, 0.12), highlight=(0.24, 0.30, 0.44))
    brass = gold()
    root = empty("unknown")
    cube("pouch", (0.0, 0.0, -0.04), (0.40, 0.22, 0.40), cloth, parent=root)
    cube("flap", (0.0, -0.02, 0.16), (0.42, 0.18, 0.12), cloth, parent=root)
    sphere("seal", (0.0, -0.13, 0.02), (0.065, 0.028, 0.065), brass, parent=root)
    cube("tie", (0.0, -0.13, 0.12), (0.04, 0.03, 0.10), brass, parent=root)
    place(root, (0.0, 0.0, 0.40), (math.radians(6), 0.0, math.radians(-10)))


BUILDERS = {
    "icon-iron-sword": icon_sword,
    "icon-steel-dagger": icon_dagger,
    "icon-hunting-bow": icon_bow,
    "icon-oak-staff": icon_staff,
    "icon-leather-vest": icon_vest,
    "icon-iron-shield": icon_shield,
    "icon-heal-potion": lambda: icon_potion((0.72, 0.08, 0.14), "heal"),
    "icon-cider-draught": lambda: icon_potion((0.78, 0.38, 0.06), "cider"),
    "icon-war-elixir": lambda: icon_potion((0.36, 0.06, 0.22), "war"),
    "icon-vault-key": icon_key,
    "icon-sealed-letter": icon_letter,
    "icon-star-chart": icon_chart,
    "icon-harbor-lantern": icon_lantern,
    "icon-brass-ring": icon_ring,
    "icon-pearl-comb": icon_comb,
    "icon-moonpetal": icon_moonpetal,
    "icon-unknown": icon_unknown,
}


def main():
    os.makedirs(OUT, exist_ok=True)
    blend_dir = os.path.join(ROOT, "models", "icons")
    os.makedirs(blend_dir, exist_ok=True)
    only = os.environ.get("ICON_ONLY", "")
    for key, builder in BUILDERS.items():
        if only and key not in only.split(","):
            continue
        reset_icon_scene()
        builder()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, f"{key}.blend"))
        render_still(os.path.join(OUT, f"{key}.png"))
        print("ICON", key)
    with open(os.path.join(OUT, "keys.json"), "w", encoding="utf8") as handle:
        json.dump(list(BUILDERS), handle)


if __name__ == "__main__":
    main()
