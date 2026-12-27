"""Low-poly mesh helpers for headless sprite modelling."""
from __future__ import annotations

import math

import bpy
from mathutils import Euler, Vector


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _link(obj: bpy.types.Object) -> bpy.types.Object:
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def empty(name: str, location=(0.0, 0.0, 0.0), parent=None) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_size = 0.15
    obj.location = location
    _link(obj)
    if parent is not None:
        parent_local(obj, parent)
    return obj


def parent_keep(child: bpy.types.Object, parent: bpy.types.Object) -> None:
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()


def parent_local(child: bpy.types.Object, parent: bpy.types.Object) -> None:
    """Parent so the child's location/rotation are in parent space."""
    child.parent = parent
    child.matrix_parent_inverse.identity()


def shade_smooth(obj: bpy.types.Object) -> None:
    mesh = obj.data
    if mesh is None:
        return
    for poly in mesh.polygons:
        poly.use_smooth = True


def material(
    name: str,
    color,
    roughness: float = 0.58,
    metallic: float = 0.0,
    emission=None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (color[0], color[1], color[2], alpha)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emission is not None:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        mat.blend_method = "BLEND"
    return mat


def _finish(obj, name, mat, parent):
    obj.name = name
    shade_smooth(obj)
    if mat is not None:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    if parent is not None:
        parent_local(obj, parent)
    return obj


def sphere(name, location, scale, mat, parent=None, segments=20):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=max(8, segments // 2), radius=1.0, location=location
    )
    obj = bpy.context.active_object
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(obj, name, mat, parent)


def cube(name, location, scale, mat, parent=None, rotation=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(obj, name, mat, parent)


def cylinder(name, location, radius, depth, mat, parent=None, rotation=(0.0, 0.0, 0.0), vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    return _finish(obj, name, mat, parent)


def cone(name, location, radius1, depth, mat, parent=None, rotation=(0.0, 0.0, 0.0), vertices=12):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices, radius1=radius1, radius2=0.0, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    return _finish(obj, name, mat, parent)


def torus(name, location, major, minor, mat, parent=None, rotation=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        location=location,
        rotation=rotation,
        major_segments=20,
        minor_segments=10,
    )
    obj = bpy.context.active_object
    return _finish(obj, name, mat, parent)


def painterly_material(
    name: str,
    color,
    roughness: float = 0.62,
    metallic: float = 0.0,
    emission=None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    noise_scale: float = 14.0,
    variation: float = 0.22,
    bump: float = 0.12,
) -> bpy.types.Material:
    """Principled material with noise color breakup and a soft bump, for sprite reads."""
    mat = material(
        name,
        color,
        roughness=roughness,
        metallic=metallic,
        emission=emission,
        emission_strength=emission_strength,
        alpha=alpha,
    )
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        return mat
    if nodes.get(f"{name}_noise"):
        return mat

    noise = nodes.new("ShaderNodeTexNoise")
    noise.name = f"{name}_noise"
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.55
    if "Distortion" in noise.inputs:
        noise.inputs["Distortion"].default_value = 0.35

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.name = f"{name}_ramp"
    dark = tuple(max(0.0, c * 0.62) for c in color)
    light = tuple(min(1.0, c * 1.18 + 0.04) for c in color)
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (dark[0], dark[1], dark[2], 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (light[0], light[1], light[2], 1.0)

    mix = nodes.new("ShaderNodeMixRGB")
    mix.name = f"{name}_mix"
    mix.blend_type = "MIX"
    mix.inputs["Fac"].default_value = variation
    mix.inputs["Color1"].default_value = (color[0], color[1], color[2], 1.0)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], mix.inputs["Color2"])
    links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])

    bump_node = nodes.new("ShaderNodeBump")
    bump_node.name = f"{name}_bump"
    bump_node.inputs["Strength"].default_value = bump
    bump_node.inputs["Distance"].default_value = 0.08
    links.new(noise.outputs["Fac"], bump_node.inputs["Height"])
    links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def illustrated_material(
    name: str,
    color,
    shadow=None,
    highlight=None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
) -> bpy.types.Material:
    """Three-band toon material so sprites read as illustrated shapes, not clay."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (color[0], color[1], color[2], alpha)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    diffuse = nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    to_rgb = nodes.new("ShaderNodeShaderToRGB")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"

    if shadow is None:
        shadow = (color[0] * 0.42, color[1] * 0.40, min(1.0, color[2] * 0.48 + 0.04))
    if highlight is None:
        highlight = (
            min(1.0, color[0] * 1.12 + 0.10),
            min(1.0, color[1] * 1.08 + 0.07),
            min(1.0, color[2] * 0.92 + 0.02),
        )

    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (shadow[0], shadow[1], shadow[2], 1.0)
    ramp.color_ramp.elements[1].position = 0.34
    ramp.color_ramp.elements[1].color = (color[0], color[1], color[2], 1.0)
    hi = ramp.color_ramp.elements.new(0.78)
    hi.color = (highlight[0], highlight[1], highlight[2], 1.0)

    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value = 1.0 + emission_strength
    links.new(diffuse.outputs["BSDF"], to_rgb.inputs["Shader"])
    links.new(to_rgb.outputs["Color"], ramp.inputs["Fac"])

    # Break flat toon bands with a light painted grain so fur and cloth do not read as clay.
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 22.0
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.48
    grain = nodes.new("ShaderNodeValToRGB")
    grain.color_ramp.elements[0].position = 0.32
    grain.color_ramp.elements[0].color = (0.78, 0.74, 0.70, 1.0)
    grain.color_ramp.elements[1].position = 0.74
    grain.color_ramp.elements[1].color = (1.0, 0.97, 0.92, 1.0)
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs["Fac"].default_value = 0.28
    links.new(noise.outputs["Fac"], grain.inputs["Fac"])
    links.new(ramp.outputs["Color"], mix.inputs["Color1"])
    links.new(grain.outputs["Color"], mix.inputs["Color2"])
    links.new(mix.outputs["Color"], emission.inputs["Color"])

    if alpha < 1.0:
        transparent = nodes.new("ShaderNodeBsdfTransparent")
        mix = nodes.new("ShaderNodeMixShader")
        mix.inputs["Fac"].default_value = alpha
        links.new(transparent.outputs["BSDF"], mix.inputs[1])
        links.new(emission.outputs["Emission"], mix.inputs[2])
        links.new(mix.outputs["Shader"], output.inputs["Surface"])
        mat.blend_method = "BLEND"
    else:
        links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return mat


def add_outline(obj: bpy.types.Object, outline_mat: bpy.types.Material, scale: float = 1.045) -> bpy.types.Object | None:
    if obj.type != "MESH":
        return None
    outline = obj.copy()
    outline.data = obj.data.copy()
    outline.name = f"{obj.name}_outline"
    _link(outline)
    outline.parent = obj
    outline.matrix_parent_inverse = obj.matrix_world.inverted()
    outline.location = (0.0, 0.0, 0.0)
    outline.rotation_euler = (0.0, 0.0, 0.0)
    outline.scale = (scale, scale, scale)
    outline.data.materials.clear()
    outline.data.materials.append(outline_mat)
    for poly in outline.data.polygons:
        poly.use_smooth = True
    mod = outline.modifiers.new("solidify_outline", "SOLIDIFY")
    mod.thickness = 0.012
    mod.offset = 1.0
    mod.use_flip_normals = True
    outline.hide_render = False
    return outline


def outline_hierarchy(root: bpy.types.Object, outline_mat: bpy.types.Material) -> None:
    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH" and not obj.name.endswith("_outline")]
    for obj in meshes:
        add_outline(obj, outline_mat)


def set_pose(obj: bpy.types.Object, location=None, rotation=None, scale=None) -> None:
    if location is not None:
        obj.location = location
    if rotation is not None:
        obj.rotation_euler = Euler(rotation)
    if scale is not None:
        obj.scale = scale


def look_at(obj: bpy.types.Object, target) -> None:
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def deg(value: float) -> float:
    return math.radians(value)
