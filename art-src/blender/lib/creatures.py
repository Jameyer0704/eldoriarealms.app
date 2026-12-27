"""Slice creature models: Rivervale wolf and Whisperwood goblin. PG-13, no gore."""
from __future__ import annotations

import math

from .mesh import cone, cube, cylinder, empty, illustrated_material, sphere
from .palette import (
    BRASS,
    CREAM,
    EYE_DARK,
    EYE_GOLD,
    GOBLIN_HAIR,
    GOBLIN_SKIN,
    GOBLIN_SKIN_DARK,
    LEATHER,
    NAVY,
    SHIRT,
    TROUSER,
    VEST,
    WOLF_CREAM,
    WOLF_FUR,
    WOLF_FUR_DARK,
    WOLF_FUR_MID,
    WOLF_SADDLE,
    WOOD,
    WOOD_DARK,
)


def _shadow(root, radius=0.55, y=0.0):
    mat = illustrated_material("contact_shadow", (0.07, 0.06, 0.08), shadow=(0.07, 0.06, 0.08), highlight=(0.07, 0.06, 0.08), alpha=0.34)
    # Stay in world space so death poses do not tip the shadow into a disk.
    return sphere("contact_shadow", (0.0, y, 0.012), (radius, radius * 0.55, 0.012), mat, None, segments=16)


def _rest(parts):
    return {
        name: (obj.location.copy(), obj.rotation_euler.copy(), obj.scale.copy())
        for name, obj in parts.items()
        if hasattr(obj, "location")
    }


def _restore(parts):
    rest = parts["rest"]
    for name, (loc, rot, scale) in rest.items():
        obj = parts[name]
        obj.location = loc.copy()
        obj.rotation_euler = rot.copy()
        obj.scale = scale.copy()
    root = parts["root"]
    yaw = root.rotation_euler.z
    root.location = (0.0, 0.0, 0.0)
    root.rotation_euler = (0.0, 0.0, yaw)
    root.scale = (1.0, 1.0, 1.0)


def _wolf_materials():
    return {
        "fur": illustrated_material("wolf_fur", WOLF_FUR, shadow=(0.08, 0.04, 0.03), highlight=(0.40, 0.24, 0.14)),
        "fur_mid": illustrated_material("wolf_fur_mid", WOLF_FUR_MID, shadow=(0.06, 0.03, 0.02), highlight=(0.30, 0.18, 0.11)),
        "fur_dark": illustrated_material("wolf_fur_dark", WOLF_FUR_DARK, shadow=(0.03, 0.02, 0.02), highlight=(0.20, 0.12, 0.08)),
        "saddle": illustrated_material("wolf_saddle", WOLF_SADDLE, shadow=(0.04, 0.02, 0.02), highlight=(0.22, 0.12, 0.08)),
        "cream": illustrated_material("wolf_cream", WOLF_CREAM, shadow=(0.46, 0.32, 0.18), highlight=(0.96, 0.84, 0.62)),
        "nose": illustrated_material("wolf_nose", (0.12, 0.08, 0.08), shadow=(0.06, 0.04, 0.04), highlight=(0.28, 0.18, 0.16)),
        "eye": illustrated_material("wolf_eye", EYE_GOLD, shadow=(0.62, 0.42, 0.12), highlight=(1.0, 0.88, 0.42), emission_strength=0.35),
        "pupil": illustrated_material("wolf_pupil", EYE_DARK, shadow=EYE_DARK, highlight=(0.18, 0.14, 0.12)),
        "inner_ear": illustrated_material("wolf_inner_ear", (0.58, 0.36, 0.34), shadow=(0.32, 0.18, 0.18), highlight=(0.72, 0.48, 0.42)),
    }


def build_wolf():
    mats = _wolf_materials()
    root = empty("wolf_root", (0.0, 0.0, 0.0))
    parts = {"root": root}
    parts["shadow"] = _shadow(root, radius=0.42, y=0.02)

    parts["body"] = sphere("wolf_body", (0.0, 0.06, 0.46), (0.17, 0.36, 0.14), mats["fur"], root, segments=24)
    parts["saddle"] = sphere("wolf_saddle", (0.0, 0.10, 0.57), (0.12, 0.24, 0.06), mats["saddle"], root, segments=20)
    parts["chest"] = sphere("wolf_chest", (0.0, -0.24, 0.44), (0.18, 0.16, 0.16), mats["fur"], root, segments=22)
    parts["ruff"] = sphere("wolf_ruff", (0.0, -0.30, 0.36), (0.17, 0.12, 0.13), mats["cream"], root, segments=18)
    parts["belly"] = sphere("wolf_belly", (0.0, 0.02, 0.32), (0.10, 0.20, 0.06), mats["cream"], root, segments=18)
    parts["rump"] = sphere("wolf_rump", (0.0, 0.34, 0.44), (0.15, 0.14, 0.13), mats["fur_mid"], root, segments=20)

    parts["neck"] = empty("wolf_neck", (0.0, -0.34, 0.50), root)
    cylinder("wolf_neck_mesh", (0.0, -0.02, -0.02), 0.074, 0.15, mats["fur"], parts["neck"], rotation=(math.radians(62), 0.0, 0.0))

    parts["head"] = empty("wolf_head", (0.0, -0.48, 0.58), root)
    sphere("wolf_skull", (0.0, 0.0, 0.0), (0.15, 0.155, 0.135), mats["fur"], parts["head"], segments=22)
    sphere("wolf_cheek_l", (-0.085, -0.02, -0.03), (0.065, 0.075, 0.058), mats["fur_mid"], parts["head"], segments=14)
    sphere("wolf_cheek_r", (0.085, -0.02, -0.03), (0.065, 0.075, 0.058), mats["fur_mid"], parts["head"], segments=14)
    parts["snout"] = sphere("wolf_snout", (0.0, -0.18, -0.055), (0.058, 0.17, 0.052), mats["cream"], parts["head"], segments=16)
    sphere("wolf_nose", (0.0, -0.32, -0.04), (0.034, 0.028, 0.026), mats["nose"], parts["head"], segments=12)
    parts["jaw"] = empty("wolf_jaw", (0.0, -0.14, -0.085), parts["head"])
    sphere("wolf_jaw_mesh", (0.0, -0.11, -0.02), (0.046, 0.13, 0.026), mats["cream"], parts["jaw"], segments=12)

    parts["ear_l"] = empty("wolf_ear_l", (-0.075, 0.02, 0.11), parts["head"])
    cone("wolf_ear_l_mesh", (0.0, 0.0, 0.17), 0.058, 0.34, mats["fur_dark"], parts["ear_l"], rotation=(math.radians(-12), 0.0, math.radians(18)))
    sphere("wolf_ear_l_in", (0.0, -0.014, 0.10), (0.026, 0.014, 0.08), mats["inner_ear"], parts["ear_l"], segments=10)
    parts["ear_r"] = empty("wolf_ear_r", (0.08, 0.02, 0.11), parts["head"])
    cone("wolf_ear_r_mesh", (0.0, 0.0, 0.17), 0.058, 0.34, mats["fur_dark"], parts["ear_r"], rotation=(math.radians(-12), 0.0, math.radians(-18)))
    sphere("wolf_ear_r_in", (0.0, -0.014, 0.10), (0.026, 0.014, 0.08), mats["inner_ear"], parts["ear_r"], segments=10)

    sphere("wolf_eye_l", (-0.058, -0.105, 0.024), (0.032, 0.018, 0.030), mats["eye"], parts["head"], segments=12)
    sphere("wolf_eye_r", (0.058, -0.105, 0.024), (0.032, 0.018, 0.030), mats["eye"], parts["head"], segments=12)
    sphere("wolf_pupil_l", (-0.058, -0.118, 0.024), (0.014, 0.008, 0.015), mats["pupil"], parts["head"], segments=8)
    sphere("wolf_pupil_r", (0.058, -0.118, 0.024), (0.014, 0.008, 0.015), mats["pupil"], parts["head"], segments=8)
    sphere("wolf_brow_l", (-0.055, -0.08, 0.05), (0.03, 0.02, 0.012), mats["fur_dark"], parts["head"], segments=10)
    sphere("wolf_brow_r", (0.055, -0.08, 0.05), (0.03, 0.02, 0.012), mats["fur_dark"], parts["head"], segments=10)

    # Fur clumps break the clay silhouette so the wolf reads at sprite size.
    clumps = (
        (-0.10, 0.18, 0.56, 0.05, 0.07, 0.04),
        (0.10, 0.18, 0.56, 0.05, 0.07, 0.04),
        (-0.12, -0.02, 0.54, 0.045, 0.06, 0.04),
        (0.12, -0.02, 0.54, 0.045, 0.06, 0.04),
        (0.0, 0.28, 0.56, 0.06, 0.07, 0.045),
        (-0.08, -0.22, 0.52, 0.05, 0.05, 0.04),
        (0.08, -0.22, 0.52, 0.05, 0.05, 0.04),
        (0.0, -0.08, 0.58, 0.05, 0.06, 0.035),
        (-0.06, 0.10, 0.60, 0.04, 0.05, 0.045),
        (0.05, 0.22, 0.59, 0.04, 0.05, 0.04),
        (0.0, 0.40, 0.54, 0.05, 0.05, 0.04),
        (-0.11, -0.28, 0.48, 0.045, 0.05, 0.04),
        (0.11, -0.28, 0.48, 0.045, 0.05, 0.04),
    )
    for i, (x, y, z, sx, sy, sz) in enumerate(clumps):
        sphere(f"wolf_clump_{i}", (x, y, z), (sx, sy, sz), mats["fur_mid"], root, segments=10)

    parts["tail"] = empty("wolf_tail", (0.0, 0.40, 0.48), root)
    parts["tail"].rotation_euler.x = math.radians(-42)
    sphere("wolf_tail_base", (0.0, 0.06, 0.02), (0.06, 0.09, 0.055), mats["fur_mid"], parts["tail"], segments=12)
    sphere("wolf_tail_mid", (0.0, 0.16, 0.07), (0.072, 0.10, 0.068), mats["fur"], parts["tail"], segments=12)
    sphere("wolf_tail_tip", (0.0, 0.26, 0.12), (0.085, 0.09, 0.078), mats["cream"], parts["tail"], segments=12)

    legs = {
        "fl": (-0.12, -0.18, 0.36),
        "fr": (0.12, -0.18, 0.36),
        "bl": (-0.12, 0.22, 0.36),
        "br": (0.12, 0.22, 0.36),
    }
    for key, (x, y, z) in legs.items():
        hip = empty(f"wolf_hip_{key}", (x, y, z), root)
        cylinder(f"wolf_thigh_{key}", (0.0, 0.0, -0.09), 0.048, 0.18, mats["fur"], hip, vertices=14)
        cylinder(f"wolf_shin_{key}", (0.0, -0.01, -0.24), 0.034, 0.16, mats["fur_dark"], hip, vertices=12)
        sphere(f"wolf_paw_{key}", (0.0, -0.04, -0.35), (0.050, 0.078, 0.030), mats["fur_dark"], hip, segments=12)
        sphere(f"wolf_toe_{key}", (0.0, -0.085, -0.355), (0.034, 0.028, 0.016), mats["cream"], hip, segments=8)
        parts[f"hip_{key}"] = hip

    parts["rest"] = _rest(parts)
    return parts


def pose_wolf(parts, anim: str, frame: int) -> None:
    t = frame / 4.0
    wave = math.sin(t * math.tau)
    wave2 = math.sin(t * math.tau + math.pi)
    root = parts["root"]
    _restore(parts)

    if anim == "idle":
        bob = 0.018 * math.sin(t * math.tau)
        parts["body"].location.z += bob
        parts["chest"].location.z += bob * 0.7
        parts["head"].location.z += bob * 0.45
        parts["head"].rotation_euler.z = 0.06 * wave
        parts["tail"].rotation_euler.z = 0.35 * wave
        parts["tail"].rotation_euler.x = 0.16 * wave2
        parts["ear_l"].rotation_euler.x = 0.08 * wave
        parts["ear_r"].rotation_euler.x = 0.08 * wave2
    elif anim == "move":
        parts["body"].location.z += 0.035 * abs(wave)
        parts["rump"].location.z += 0.02 * abs(wave2)
        parts["hip_fl"].rotation_euler.x = 0.7 * wave
        parts["hip_br"].rotation_euler.x = 0.7 * wave
        parts["hip_fr"].rotation_euler.x = 0.7 * wave2
        parts["hip_bl"].rotation_euler.x = 0.7 * wave2
        parts["head"].rotation_euler.x = 0.08 * wave
        parts["tail"].rotation_euler.z = 0.4 * wave
        parts["tail"].rotation_euler.x = 0.2
        root.location.y = -0.03 * wave
    elif anim == "attack":
        # Jaw opens wide so the bite reads at 0.5 scale. Lunge stays short enough
        # that the left-facing snout keeps a 2px margin inside the 96px cell.
        lunge = [0.0, 0.08, 0.16, 0.05][frame]
        jaw = [0.28, 0.82, 1.18, 0.38][frame]
        root.location.y = -lunge
        parts["head"].location.y -= lunge * 0.35
        parts["head"].rotation_euler.x = -0.38 - jaw * 0.16
        parts["jaw"].rotation_euler.x = jaw
        parts["jaw"].location.z -= jaw * 0.05
        parts["chest"].location.y -= lunge * 0.45
        parts["hip_fl"].rotation_euler.x = [0.15, 0.55, 0.85, 0.28][frame]
        parts["hip_fr"].rotation_euler.x = [0.15, 0.55, 0.85, 0.28][frame]
        parts["ear_l"].rotation_euler.x = -0.32
        parts["ear_r"].rotation_euler.x = -0.32
        parts["tail"].rotation_euler.x = -0.42
    elif anim == "hurt":
        recoil = [0.0, 0.12, 0.07, 0.02][frame]
        root.location.y = recoil
        root.rotation_euler.x = [0.0, -0.22, -0.12, -0.04][frame]
        parts["head"].rotation_euler.x = [0.0, 0.28, 0.14, 0.04][frame]
        parts["ear_l"].rotation_euler.x = [0.0, 0.45, 0.25, 0.08][frame]
        parts["ear_r"].rotation_euler.x = [0.0, 0.45, 0.25, 0.08][frame]
        parts["tail"].rotation_euler.x = [0.0, 0.4, 0.2, 0.05][frame]
    elif anim == "death":
        # PG-13: knees fold and the wolf settles low. Keep the head, ears, and tail readable.
        sink = [0.0, 0.06, 0.14, 0.18][frame]
        root.location.z = -sink
        root.rotation_euler.y = [0.0, 0.08, 0.18, 0.24][frame]
        root.rotation_euler.x = [0.0, 0.06, 0.10, 0.12][frame]
        parts["head"].location.z -= [0.0, 0.04, 0.10, 0.12][frame]
        parts["head"].rotation_euler.x = [0.0, 0.18, 0.32, 0.36][frame]
        parts["hip_fl"].rotation_euler.x = [0.0, 0.55, 0.95, 1.05][frame]
        parts["hip_fr"].rotation_euler.x = [0.0, 0.45, 0.85, 0.95][frame]
        parts["hip_bl"].rotation_euler.x = [0.0, -0.35, -0.7, -0.8][frame]
        parts["hip_br"].rotation_euler.x = [0.0, -0.28, -0.6, -0.7][frame]
        parts["tail"].rotation_euler.x = math.radians(-48) + [0.0, 0.2, 0.4, 0.45][frame]
        parts["ear_l"].rotation_euler.x = [0.0, 0.2, 0.35, 0.4][frame]
        parts["ear_r"].rotation_euler.x = [0.0, 0.2, 0.35, 0.4][frame]


def _goblin_materials():
    return {
        "skin": illustrated_material("goblin_skin", GOBLIN_SKIN, shadow=(0.16, 0.24, 0.12), highlight=(0.58, 0.66, 0.34)),
        "skin_dark": illustrated_material("goblin_skin_dark", GOBLIN_SKIN_DARK, shadow=(0.12, 0.16, 0.08), highlight=(0.38, 0.46, 0.22)),
        "hair": illustrated_material("goblin_hair", GOBLIN_HAIR, shadow=(0.08, 0.06, 0.05), highlight=(0.32, 0.24, 0.18)),
        "leather": illustrated_material("goblin_leather", LEATHER, shadow=(0.18, 0.10, 0.07), highlight=(0.55, 0.34, 0.20)),
        "vest": illustrated_material("goblin_vest", VEST, shadow=(0.22, 0.08, 0.10), highlight=(0.62, 0.28, 0.26)),
        "shirt": illustrated_material("goblin_shirt", SHIRT, shadow=(0.46, 0.38, 0.28), highlight=(0.92, 0.84, 0.68)),
        "trouser": illustrated_material("goblin_trouser", TROUSER, shadow=(0.10, 0.12, 0.16), highlight=(0.36, 0.38, 0.42)),
        "wood": illustrated_material("goblin_wood", WOOD, shadow=(0.22, 0.13, 0.07), highlight=(0.64, 0.42, 0.22)),
        "wood_dark": illustrated_material("goblin_wood_dark", WOOD_DARK, shadow=(0.12, 0.07, 0.04), highlight=(0.40, 0.26, 0.14)),
        "brass": illustrated_material("goblin_brass", BRASS, shadow=(0.42, 0.28, 0.10), highlight=(0.96, 0.78, 0.38), emission_strength=0.08),
        "eye": illustrated_material("goblin_eye", EYE_GOLD, shadow=(0.58, 0.38, 0.10), highlight=(1.0, 0.86, 0.40), emission_strength=0.28),
        "pupil": illustrated_material("goblin_pupil", EYE_DARK, shadow=EYE_DARK, highlight=(0.16, 0.12, 0.10)),
        "tooth": illustrated_material("goblin_tooth", CREAM, shadow=(0.62, 0.56, 0.44), highlight=(0.96, 0.92, 0.82)),
        "inner_ear": illustrated_material("goblin_inner_ear", (0.58, 0.38, 0.28), shadow=(0.32, 0.18, 0.14), highlight=(0.72, 0.50, 0.36)),
        "hat": illustrated_material("goblin_hat", (0.30, 0.16, 0.12), shadow=(0.12, 0.07, 0.05), highlight=(0.54, 0.32, 0.20)),
        "hat_band": illustrated_material("goblin_hat_band", (0.46, 0.16, 0.18), shadow=(0.22, 0.07, 0.09), highlight=(0.70, 0.30, 0.28)),
    }


def build_goblin():
    """Adult goblin raider: clothed, hunched, clearly grown. Not child-coded."""
    mats = _goblin_materials()
    root = empty("goblin_root", (0.0, 0.0, 0.0))
    parts = {"root": root}
    parts["shadow"] = _shadow(root, radius=0.28, y=0.0)

    parts["hips"] = empty("goblin_hips", (0.0, 0.02, 0.50), root)
    sphere("goblin_pelvis", (0.0, 0.0, 0.0), (0.15, 0.11, 0.09), mats["trouser"], parts["hips"], segments=16)
    cube("goblin_belt", (0.0, -0.01, 0.06), (0.30, 0.20, 0.045), mats["leather"], parts["hips"])
    cube("goblin_buckle", (0.0, -0.11, 0.06), (0.05, 0.02, 0.04), mats["brass"], parts["hips"])

    parts["torso"] = empty("goblin_torso", (0.0, 0.03, 0.70), root)
    parts["torso"].rotation_euler.x = math.radians(12)
    sphere("goblin_ribs", (0.0, 0.0, 0.04), (0.17, 0.12, 0.16), mats["shirt"], parts["torso"], segments=20)
    sphere("goblin_vest_mesh", (0.0, 0.01, 0.05), (0.185, 0.13, 0.15), mats["vest"], parts["torso"], segments=20)
    cube("goblin_vest_open", (0.0, -0.12, 0.04), (0.07, 0.03, 0.20), mats["shirt"], parts["torso"])
    sphere("goblin_shoulder_l", (-0.16, 0.0, 0.14), (0.07, 0.06, 0.055), mats["vest"], parts["torso"], segments=12)
    sphere("goblin_shoulder_r", (0.16, 0.0, 0.14), (0.07, 0.06, 0.055), mats["vest"], parts["torso"], segments=12)

    parts["neck"] = cylinder("goblin_neck", (0.0, 0.01, 0.92), 0.048, 0.08, mats["skin"], root, vertices=12)

    parts["head"] = empty("goblin_head", (0.0, -0.04, 1.06), root)
    parts["head"].rotation_euler.x = math.radians(8)
    sphere("goblin_skull", (0.0, 0.0, 0.0), (0.128, 0.122, 0.132), mats["skin"], parts["head"], segments=22)
    sphere("goblin_jaw", (0.0, -0.05, -0.08), (0.10, 0.09, 0.07), mats["skin"], parts["head"], segments=16)
    cube("goblin_brow", (0.0, -0.12, 0.05), (0.20, 0.05, 0.035), mats["skin_dark"], parts["head"])
    sphere("goblin_nose", (0.0, -0.15, -0.01), (0.038, 0.055, 0.032), mats["skin_dark"], parts["head"], segments=12)
    sphere("goblin_eye_l", (-0.055, -0.12, 0.025), (0.034, 0.018, 0.030), mats["eye"], parts["head"], segments=12)
    sphere("goblin_eye_r", (0.055, -0.12, 0.025), (0.034, 0.018, 0.030), mats["eye"], parts["head"], segments=12)
    sphere("goblin_pupil_l", (-0.055, -0.134, 0.025), (0.014, 0.008, 0.014), mats["pupil"], parts["head"], segments=8)
    sphere("goblin_pupil_r", (0.055, -0.134, 0.025), (0.014, 0.008, 0.014), mats["pupil"], parts["head"], segments=8)
    cube("goblin_mouth", (0.0, -0.13, -0.07), (0.07, 0.02, 0.016), mats["skin_dark"], parts["head"])
    cone("goblin_tusk_l", (-0.028, -0.14, -0.09), 0.012, 0.045, mats["tooth"], parts["head"], rotation=(math.radians(18), 0.0, 0.0), vertices=8)
    cone("goblin_tusk_r", (0.028, -0.14, -0.09), 0.012, 0.045, mats["tooth"], parts["head"], rotation=(math.radians(18), 0.0, 0.0), vertices=8)

    parts["ear_l"] = empty("goblin_ear_l", (-0.14, 0.0, 0.04), parts["head"])
    cone("goblin_ear_l_mesh", (-0.07, 0.0, 0.03), 0.05, 0.24, mats["skin"], parts["ear_l"], rotation=(0.0, math.radians(-78), math.radians(12)), vertices=10)
    sphere("goblin_ear_l_in", (-0.05, -0.01, 0.02), (0.03, 0.012, 0.05), mats["inner_ear"], parts["ear_l"], segments=8)
    parts["ear_r"] = empty("goblin_ear_r", (0.14, 0.0, 0.04), parts["head"])
    cone("goblin_ear_r_mesh", (0.07, 0.0, 0.03), 0.05, 0.24, mats["skin"], parts["ear_r"], rotation=(0.0, math.radians(78), math.radians(-12)), vertices=10)
    sphere("goblin_ear_r_in", (0.05, -0.01, 0.02), (0.03, 0.012, 0.05), mats["inner_ear"], parts["ear_r"], segments=8)

    sphere("goblin_hair_cap", (0.0, 0.02, 0.10), (0.13, 0.12, 0.07), mats["hair"], parts["head"], segments=14)
    sphere("goblin_hair_tuft", (0.02, 0.04, 0.16), (0.05, 0.05, 0.06), mats["hair"], parts["head"], segments=10)
    sphere("goblin_sideburn_l", (-0.12, -0.02, -0.02), (0.03, 0.04, 0.06), mats["hair"], parts["head"], segments=8)
    sphere("goblin_sideburn_r", (0.12, -0.02, -0.02), (0.03, 0.04, 0.06), mats["hair"], parts["head"], segments=8)

    # Wide brim and a bent crown keep the raider readable beside the player.
    parts["hat"] = empty("goblin_hat", (0.0, 0.01, 0.14), parts["head"])
    cylinder("goblin_hat_brim", (0.0, 0.0, 0.0), 0.21, 0.026, mats["hat"], parts["hat"], vertices=18)
    cone(
        "goblin_hat_crown",
        (0.012, 0.02, 0.13),
        0.105,
        0.26,
        mats["hat"],
        parts["hat"],
        rotation=(math.radians(-14), math.radians(10), 0.0),
        vertices=12,
    )
    cylinder("goblin_hat_band", (0.0, 0.0, 0.035), 0.112, 0.034, mats["hat_band"], parts["hat"], vertices=14)
    sphere("goblin_hat_pin", (0.07, -0.09, 0.04), (0.016, 0.016, 0.016), mats["brass"], parts["hat"], segments=8)

    parts["arm_l"] = empty("goblin_arm_l", (-0.20, 0.0, 0.82), root)
    parts["arm_l"].rotation_euler.x = math.radians(8)
    cylinder("goblin_upper_l", (0.0, 0.0, -0.10), 0.042, 0.20, mats["shirt"], parts["arm_l"], vertices=12)
    cylinder("goblin_fore_l", (0.0, -0.01, -0.26), 0.036, 0.16, mats["skin"], parts["arm_l"], vertices=12)
    sphere("goblin_hand_l", (0.0, -0.02, -0.36), (0.042, 0.038, 0.04), mats["skin_dark"], parts["arm_l"], segments=12)
    cylinder("goblin_bracer_l", (0.0, -0.01, -0.24), 0.042, 0.08, mats["leather"], parts["arm_l"], vertices=12)

    parts["arm_r"] = empty("goblin_arm_r", (0.20, 0.0, 0.82), root)
    parts["arm_r"].rotation_euler.x = math.radians(-6)
    parts["arm_r"].rotation_euler.z = math.radians(-8)
    cylinder("goblin_upper_r", (0.0, 0.0, -0.10), 0.042, 0.20, mats["shirt"], parts["arm_r"], vertices=12)
    cylinder("goblin_fore_r", (0.0, -0.01, -0.26), 0.036, 0.16, mats["skin"], parts["arm_r"], vertices=12)
    sphere("goblin_hand_r", (0.0, -0.02, -0.36), (0.042, 0.038, 0.04), mats["skin_dark"], parts["arm_r"], segments=12)
    cylinder("goblin_bracer_r", (0.0, -0.01, -0.24), 0.042, 0.08, mats["leather"], parts["arm_r"], vertices=12)
    parts["club"] = empty("goblin_club", (0.02, -0.04, -0.36), parts["arm_r"])
    # Rest the club out and slightly forward so the head reads beside the body.
    parts["club"].rotation_euler.x = math.radians(18)
    parts["club"].rotation_euler.z = math.radians(-22)
    cylinder("goblin_club_shaft", (0.0, -0.02, 0.20), 0.040, 0.54, mats["wood"], parts["club"], rotation=(math.radians(8), 0.0, 0.0), vertices=10)
    sphere("goblin_club_head", (0.0, -0.06, 0.48), (0.10, 0.10, 0.11), mats["wood_dark"], parts["club"], segments=12)
    sphere("goblin_club_knot", (0.035, -0.04, 0.43), (0.042, 0.036, 0.042), mats["wood"], parts["club"], segments=8)
    cylinder("goblin_club_wrap", (0.0, -0.01, 0.02), 0.036, 0.08, mats["leather"], parts["club"], vertices=10)

    parts["leg_l"] = empty("goblin_leg_l", (-0.08, 0.02, 0.48), root)
    cylinder("goblin_thigh_l", (0.0, 0.0, -0.12), 0.05, 0.22, mats["trouser"], parts["leg_l"], vertices=12)
    cylinder("goblin_shin_l", (0.0, 0.0, -0.30), 0.042, 0.16, mats["trouser"], parts["leg_l"], vertices=12)
    cube("goblin_boot_l", (0.0, -0.04, -0.42), (0.10, 0.16, 0.09), mats["leather"], parts["leg_l"])
    cube("goblin_cuff_l", (0.0, -0.01, -0.36), (0.11, 0.12, 0.05), mats["leather"], parts["leg_l"])

    parts["leg_r"] = empty("goblin_leg_r", (0.08, 0.02, 0.48), root)
    cylinder("goblin_thigh_r", (0.0, 0.0, -0.12), 0.05, 0.22, mats["trouser"], parts["leg_r"], vertices=12)
    cylinder("goblin_shin_r", (0.0, 0.0, -0.30), 0.042, 0.16, mats["trouser"], parts["leg_r"], vertices=12)
    cube("goblin_boot_r", (0.0, -0.04, -0.42), (0.10, 0.16, 0.09), mats["leather"], parts["leg_r"])
    cube("goblin_cuff_r", (0.0, -0.01, -0.36), (0.11, 0.12, 0.05), mats["leather"], parts["leg_r"])

    parts["rest"] = _rest(parts)
    return parts


def pose_goblin(parts, anim: str, frame: int) -> None:
    t = frame / 4.0
    wave = math.sin(t * math.tau)
    wave2 = math.sin(t * math.tau + math.pi)
    root = parts["root"]
    _restore(parts)

    if anim == "idle":
        bob = 0.014 * math.sin(t * math.tau)
        parts["torso"].location.z += bob
        parts["head"].location.z += bob * 0.8
        parts["head"].rotation_euler.z = 0.05 * wave
        parts["arm_r"].rotation_euler.x = 0.06 * wave
        parts["ear_l"].rotation_euler.z = 0.08 * wave
        parts["ear_r"].rotation_euler.z = -0.08 * wave2
    elif anim == "move":
        parts["torso"].location.z += 0.025 * abs(wave)
        parts["hips"].location.z += 0.012 * abs(wave)
        parts["leg_l"].rotation_euler.x = 0.62 * wave
        parts["leg_r"].rotation_euler.x = 0.62 * wave2
        parts["arm_l"].rotation_euler.x = 0.48 * wave2
        parts["arm_r"].rotation_euler.x = 0.32 * wave
        parts["torso"].rotation_euler.z = 0.08 * wave
        parts["head"].rotation_euler.x = 0.04 * abs(wave)
        root.location.y = -0.02 * wave
    elif anim == "attack":
        # Wind up beside the head, then drive the club across the front so the swing reads.
        parts["arm_r"].rotation_euler.x = [0.15, -0.85, -1.55, -0.35][frame]
        parts["arm_r"].rotation_euler.z = [-0.08, -0.55, 0.35, 0.05][frame]
        parts["arm_r"].rotation_euler.y = [0.0, -0.25, 0.45, 0.1][frame]
        parts["club"].rotation_euler.x = [0.32, 0.1, 0.95, 0.4][frame]
        parts["club"].rotation_euler.z = [-0.38, -0.7, 0.55, -0.15][frame]
        parts["arm_l"].rotation_euler.x = [0.14, 0.32, 0.55, 0.18][frame]
        parts["torso"].rotation_euler.x = [0.21, 0.28, 0.42, 0.24][frame]
        parts["torso"].rotation_euler.z = [0.0, -0.12, -0.28, -0.06][frame]
        parts["head"].rotation_euler.x = [0.14, 0.18, 0.26, 0.16][frame]
        root.location.y = -[0.0, 0.04, 0.12, 0.03][frame]
    elif anim == "hurt":
        root.location.y = [0.0, 0.10, 0.06, 0.02][frame]
        root.rotation_euler.x = [0.0, -0.18, -0.1, -0.03][frame]
        parts["head"].rotation_euler.x = [0.0, 0.22, 0.12, 0.03][frame]
        parts["arm_l"].rotation_euler.z = [0.0, 0.35, 0.18, 0.05][frame]
        parts["arm_r"].rotation_euler.z = [0.0, -0.25, -0.12, -0.04][frame]
        parts["ear_l"].rotation_euler.x = [0.0, 0.3, 0.15, 0.04][frame]
        parts["ear_r"].rotation_euler.x = [0.0, 0.3, 0.15, 0.04][frame]
    elif anim == "death":
        # PG-13: knees buckle and the raider settles onto one side. Club stays in hand. No gore.
        # A side fall keeps the hat and club inside the frame instead of pitching off the edge.
        root.rotation_euler.y = [0.0, 0.18, 0.46, 0.70][frame]
        root.rotation_euler.x = [0.0, 0.06, 0.12, 0.14][frame]
        root.location.z = -[0.0, 0.01, 0.04, 0.06][frame]
        root.location.x = [0.0, 0.01, 0.03, 0.04][frame]
        parts["shadow"].location.x = [0.0, 0.01, 0.02, 0.03][frame]
        parts["leg_l"].rotation_euler.x = [0.0, 0.35, 0.62, 0.78][frame]
        parts["leg_r"].rotation_euler.x = [0.0, 0.22, 0.48, 0.62][frame]
        parts["arm_l"].rotation_euler.z = [0.0, 0.2, 0.4, 0.5][frame]
        parts["head"].rotation_euler.x = [0.0, 0.12, 0.22, 0.28][frame]
        parts["hat"].rotation_euler.z = [0.0, 0.08, 0.16, 0.2][frame]


BUILDERS = {
    # Leave room for the left-facing bite. The offset 3/4 camera puts that snout
    # closer to the frame edge than the right-facing bite.
    # At 0.5 display scale the wolf stays shorter and longer than the 64x96 player.
    "wolf": (build_wolf, pose_wolf, 2.16, (0.0, -0.02, 0.50)),
    # Hat, ears, club, and the side death pose stay inside the frame.
    # The goblin reads clearly shorter than the player at the shared 0.5 scale.
    "goblin": (build_goblin, pose_goblin, 1.94, (0.0, 0.0, 0.70)),
}
