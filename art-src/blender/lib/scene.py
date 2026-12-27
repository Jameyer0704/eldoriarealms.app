"""Shared orthographic 3/4 camera, romantasy lighting, and EEVEE sprite settings."""
from __future__ import annotations

import math

import bpy

from .mesh import empty, look_at, material
from .palette import LANTERN, NAVY, PLUM, TEAL, WINE


FRAME_PX = 96
RENDER_PX = 192  # 2x supersample, downscaled after render
DIRECTIONS = ("down", "left", "right", "up")
# Camera sits on -Y and looks toward +Y, with screen-right along +X.
# A model faces -Y at yaw 0 (toward the camera / down the screen).
# Negative yaw turns the nose to screen-left; positive yaw turns it to screen-right.
DIRECTION_YAW = {
    "down": 0.0,
    "left": math.radians(-90.0),
    "right": math.radians(90.0),
    "up": math.radians(180.0),
}
ANIMS = ("idle", "move", "attack", "hurt", "death")
FRAMES_PER_ANIM = 4


def configure_render(
    scene: bpy.types.Scene,
    width: int = RENDER_PX,
    height: int = RENDER_PX,
    samples: int = 1,
) -> None:
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = samples
    scene.render.filter_size = 0.01
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.fps = 12
    # Standard keeps lantern gold and cloth color from washing out under AgX.
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.display_settings.display_device = "sRGB"
    world = bpy.data.worlds.new("romantasy_world")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (NAVY[0], NAVY[1], NAVY[2], 1.0)
        bg.inputs[1].default_value = 0.42


def setup_camera(scene: bpy.types.Scene, ortho_scale: float = 2.35, target=(0.0, 0.0, 0.62)):
    look = empty("cam_target", target)
    cam_data = bpy.data.cameras.new("sprite_cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.05
    cam_data.clip_end = 40.0
    cam = bpy.data.objects.new("sprite_cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (2.35, -6.1, 1.95)
    look_at(cam, target)
    scene.camera = cam
    return cam, look


def setup_lights(scene: bpy.types.Scene) -> None:
    key = bpy.data.lights.new("key_lantern", "SUN")
    key.energy = 4.2
    key.color = (1.0, 0.88, 0.68)
    key.angle = math.radians(8)
    key_obj = bpy.data.objects.new("key_lantern", key)
    scene.collection.objects.link(key_obj)
    key_obj.rotation_euler = (math.radians(52), math.radians(-16), math.radians(42))

    fill = bpy.data.lights.new("fill_teal", "AREA")
    fill.energy = 55.0
    fill.color = (0.42, 0.62, 0.66)
    fill.size = 4.5
    fill_obj = bpy.data.objects.new("fill_teal", fill)
    scene.collection.objects.link(fill_obj)
    fill_obj.location = (-2.4, -1.6, 1.8)
    look_at(fill_obj, (0.0, 0.0, 0.6))

    rim = bpy.data.lights.new("rim_wine", "SUN")
    rim.energy = 2.15
    rim.color = (0.98, 0.64, 0.52)
    rim_obj = bpy.data.objects.new("rim_wine", rim)
    scene.collection.objects.link(rim_obj)
    rim_obj.rotation_euler = (math.radians(62), math.radians(18), math.radians(205))

    bounce = bpy.data.lights.new("bounce_gold", "POINT")
    bounce.energy = 28.0
    bounce.color = LANTERN
    bounce_obj = bpy.data.objects.new("bounce_gold", bounce)
    scene.collection.objects.link(bounce_obj)
    bounce_obj.location = (-1.2, -2.0, 0.35)


def outline_material():
    return material("plum_outline", PLUM, roughness=1.0)


def render_still(path: str) -> None:
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
