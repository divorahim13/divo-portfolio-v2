import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MODELS_DIR = os.path.join(BASE_DIR, "public", "models")
RENDERS_DIR = os.path.join(BASE_DIR, "public", "renders")
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablock in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(datablock):
            if item.users == 0:
                datablock.remove(item)


def make_mat(name, base_color=(0.12, 0.14, 0.18, 1.0), metallic=0.2, roughness=0.45,
             emission_color=None, emission_strength=0.0, coat=0.0, transmission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        return mat
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Transmission Weight" in bsdf.inputs and transmission > 0.0:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if emission_color is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission_color
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, loc, size, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, radius, depth, mat, rot=(0, 0, 0), segs=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def add_torus(name, loc, major_r, minor_r, mat, rot=(0, 0, 0), maj_seg=36, min_seg=12):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r, minor_radius=minor_r,
        major_segments=maj_seg, minor_segments=min_seg,
        location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def configure_cycles(res_x=960, res_y=540, samples=22):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    try:
        scene.cycles.use_denoising = True
    except Exception:
        pass

    configured_gpu = False
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for dev_type in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = dev_type
                prefs.get_devices()
                gpus = [d for d in prefs.devices if d.type != "CPU"]
                if gpus:
                    for d in prefs.devices:
                        d.use = True
                    scene.cycles.device = "GPU"
                    configured_gpu = True
                    print(f"[Blender] Cycles using GPU ({dev_type})")
                    break
            except Exception:
                continue
    except Exception:
        pass
    if not configured_gpu:
        scene.cycles.device = "CPU"
        print("[Blender] Cycles using CPU fallback")

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    if scene.world is None:
        scene.world = bpy.data.worlds.new("StudioWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.008, 0.011, 0.018, 1.0)
        bg.inputs["Strength"].default_value = 0.25


def setup_camera_target(cam_loc, target_loc, lens=42.0):
    bpy.ops.object.camera_add(location=cam_loc)
    cam = bpy.context.active_object
    cam.data.lens = lens
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = (Vector(target_loc) - Vector(cam_loc)).length
    cam.data.dof.aperture_fstop = 4.0
    direction = Vector(target_loc) - Vector(cam_loc)
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam.rotation_euler = rot_quat.to_euler()
    bpy.context.scene.camera = cam
    return cam


def add_area_light(name, loc, target_loc, energy, size, color=(1.0, 1.0, 1.0)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    lobj = bpy.context.active_object
    lobj.name = name
    lobj.data.energy = energy
    lobj.data.size = size
    lobj.data.color = color
    direction = Vector(target_loc) - Vector(loc)
    lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lobj


def add_studio_floor(mat, z=-0.02):
    bpy.ops.mesh.primitive_plane_add(size=36.0, location=(0, 0, z))
    floor = bpy.context.active_object
    floor.name = "StudioFloor"
    floor.data.materials.append(mat)
    return floor


def _gantry_materials():
    steel_dark = make_mat("GantrySteelDark", (0.055, 0.062, 0.075, 1.0), metallic=0.85, roughness=0.34)
    steel_bright = make_mat("GantrySteelBright", (0.70, 0.73, 0.78, 1.0), metallic=0.90, roughness=0.24)
    chrome = make_mat("GantryChrome", (0.86, 0.89, 0.93, 1.0), metallic=0.96, roughness=0.14)
    rubber_blk = make_mat("RubberCable", (0.025, 0.028, 0.034, 1.0), metallic=0.12, roughness=0.58)
    led_orange = make_mat(
        "LedOrange", (0.98, 0.37, 0.16, 1.0), metallic=0.1, roughness=0.2,
        emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=5.5
    )
    return steel_dark, steel_bright, chrome, rubber_blk, led_orange


def build_gantry_rail_glb():
    clear_scene()
    steel_dark, steel_bright, _, _, _ = _gantry_materials()

    # Continuous modular overhead monorail segment spanning 16.0 units along Blender Y (exports to Three.js Z)
    add_box("RailLeft", (-0.24, 0.0, 0.0), (0.11, 16.0, 0.12), steel_bright, bevel=0.01)
    add_box("RailRight", (0.24, 0.0, 0.0), (0.11, 16.0, 0.12), steel_bright, bevel=0.01)
    add_box("RailSpine", (0.0, 0.0, 0.06), (0.62, 16.0, 0.05), steel_dark, bevel=0.008)

    for y in range(-8, 8):
        add_box(f"CrossTie_{y}", (0.0, float(y) + 0.5, 0.02), (0.76, 0.07, 0.05), steel_bright, bevel=0.006)

    out_path = os.path.join(MODELS_DIR, "gantry_rail.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True, export_apply=True)
    print(f"[Blender] Exported {out_path}")


def build_gantry_arm_glb():
    clear_scene()
    steel_dark, steel_bright, chrome, rubber_blk, led_orange = _gantry_materials()

    # Per-station vertical actuator & pinch-clamp spanning z=0.0 (jaw) to z=1.28 (rolling carriage under rail)
    add_box("ClampBody", (0, 0, 0.04), (0.28, 0.09, 0.075), steel_dark, bevel=0.008)
    add_box("ClampFrontJaw", (0, -0.032, -0.014), (0.26, 0.018, 0.065), steel_dark, bevel=0.004)
    add_box("ClampBackJaw", (0, 0.032, -0.014), (0.26, 0.018, 0.065), steel_dark, bevel=0.004)
    add_cyl("ClampBoltL", (-0.085, -0.044, -0.012), 0.009, 0.010, chrome, rot=(math.pi / 2, 0, 0), segs=16)
    add_cyl("ClampBoltR", (0.085, -0.044, -0.012), 0.009, 0.010, chrome, rot=(math.pi / 2, 0, 0), segs=16)

    # Telescoping chrome mast (z=0.08 to 1.12)
    add_box("ClevisYoke", (0, 0, 0.12), (0.16, 0.10, 0.11), steel_dark, bevel=0.008)
    add_cyl("MastLower", (0, 0, 0.44), 0.036, 0.56, chrome, segs=32)
    add_cyl("CollarLow", (0, 0, 0.26), 0.058, 0.05, steel_bright, segs=32)
    add_cyl("CollarMid", (0, 0, 0.66), 0.066, 0.06, steel_bright, segs=32)
    add_cyl("MastUpper", (0, 0, 0.90), 0.052, 0.48, steel_dark, segs=32)
    add_cyl("GuideRodL", (-0.092, 0, 0.62), 0.013, 0.94, chrome, segs=20)
    add_cyl("GuideRodR", (0.092, 0, 0.62), 0.013, 0.94, chrome, segs=20)

    # 14-turn black coiled spiral cord
    for i in range(14):
        z_ring = 0.16 + i * 0.068
        add_torus(
            f"Coil_{i}",
            (0.078, -0.015, z_ring),
            0.036,
            0.009,
            rubber_blk,
            rot=(math.radians(16), math.radians(10), 0),
            maj_seg=28,
            min_seg=10,
        )

    # Overhead sensor carriage & bogie rollers (z=1.18 to 1.28)
    add_box("CarriageBox", (0, 0, 1.18), (0.44, 0.36, 0.14), steel_dark, bevel=0.012)
    add_box("CarriageLed", (0, -0.184, 1.18), (0.22, 0.012, 0.020), led_orange)
    add_box("BogieAxle", (0, 0, 1.26), (0.74, 0.10, 0.055), steel_bright, bevel=0.006)
    for sx in (-0.35, 0.35):
        for sy in (-0.12, 0.12):
            add_cyl(f"Roller_{sx}_{sy}", (sx, sy, 1.26), 0.042, 0.032, chrome, rot=(0, math.pi / 2, 0), segs=20)

    out_path = os.path.join(MODELS_DIR, "gantry_arm.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True, export_apply=True)
    print(f"[Blender] Exported {out_path}")


def build_featured_screen_glb():
    clear_scene()
    body_mat = make_mat("FeaturedBodyMat", (0.05, 0.058, 0.075, 1.0), metallic=0.72, roughness=0.34, coat=0.15)
    art_mat = make_mat("FeaturedArtMat", (0.95, 0.95, 0.95, 1.0), metallic=0.04, roughness=0.45, coat=0.02)

    # Precision 16:9 3D cinema tablet (2.22w x 1.25h x 0.036d in Three.js Y-up)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    body = bpy.context.active_object
    body.name = "FeaturedScreenBody"
    body.scale = (2.22, 0.036, 1.25)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bm = bmesh.new()
    bm.from_mesh(body.data)
    corner_edges = [
        e for e in bm.edges
        if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.015
        and abs(e.verts[0].co.x - e.verts[1].co.x) < 0.005
        and abs(e.verts[0].co.z - e.verts[1].co.z) < 0.005
    ]
    bmesh.ops.bevel(
        bm,
        geom=corner_edges,
        offset=0.068,
        offset_type="OFFSET",
        segments=6,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    rim_edges = [
        e for e in bm.edges
        if abs(e.verts[0].co.y - e.verts[1].co.y) < 0.005
    ]
    bmesh.ops.bevel(
        bm,
        geom=rim_edges,
        offset=0.005,
        offset_type="OFFSET",
        segments=2,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bm.to_mesh(body.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    body.data.materials.append(body_mat)

    # Front UV-mapped artwork plane facing -Y in Blender (+Z in Three.js)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -0.0192, 0), rotation=(math.pi / 2, 0, 0))
    face = bpy.context.active_object
    face.name = "FeaturedScreenFace"
    face.scale = (2.19, 1.22, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    face.data.materials.append(art_mat)

    out_path = os.path.join(MODELS_DIR, "featured_screen.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True, export_apply=True)
    print(f"[Blender] Exported {out_path}")


def build_vault_card_glb():
    clear_scene()
    # Matte architectural anodized body (tinted per-instance in Three.js via instanceColor!)
    rim_mat = make_mat("CardRim", (0.75, 0.75, 0.77, 1.0), metallic=0.28, roughness=0.56, coat=0.05)
    face_mat = make_mat("CardArtFace", (0.94, 0.94, 0.94, 1.0), metallic=0.08, roughness=0.54, coat=0.02)

    # Precision 16:10 archival rack folder (2.20w x 1.38h x 0.034d)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    rim = bpy.context.active_object
    rim.name = "VaultCardRim"
    rim.scale = (2.20, 0.034, 1.38)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bm = bmesh.new()
    bm.from_mesh(rim.data)
    corner_edges = [
        e for e in bm.edges
        if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.015
        and abs(e.verts[0].co.x - e.verts[1].co.x) < 0.005
        and abs(e.verts[0].co.z - e.verts[1].co.z) < 0.005
    ]
    bmesh.ops.bevel(
        bm,
        geom=corner_edges,
        offset=0.085,
        offset_type="OFFSET",
        segments=5,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    rim_edges = [
        e for e in bm.edges
        if abs(e.verts[0].co.y - e.verts[1].co.y) < 0.005
    ]
    bmesh.ops.bevel(
        bm,
        geom=rim_edges,
        offset=0.005,
        offset_type="OFFSET",
        segments=1,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bm.to_mesh(rim.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(rim_mat)

    # Front UV-mapped landscape artwork face
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -0.0182, 0), rotation=(math.pi / 2, 0, 0))
    face_front = bpy.context.active_object
    face_front.name = "VaultCardFace"
    face_front.scale = (2.14, 1.32, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    face_front.data.materials.append(face_mat)

    out_path = os.path.join(MODELS_DIR, "vault_card.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True, export_apply=True)
    print(f"[Blender] Exported {out_path}")


def render_showreel_hero():
    clear_scene()
    configure_cycles(res_x=1440, res_y=810, samples=36)
    bpy.context.scene.cycles.volume_step_rate = 0.5
    bpy.context.scene.cycles.volume_max_steps = 64

    # Deep midnight obsidian matte-rock mountain ridges
    obsidian = make_mat("ObsidianMountain", (0.008, 0.012, 0.018, 1.0), metallic=0.08, roughness=0.82, coat=0.0)
    ridge_far = make_mat("ObsidianFar", (0.004, 0.006, 0.010, 1.0), metallic=0.04, roughness=0.90, coat=0.0)
    star_mat = make_mat("StarMote", (0.85, 0.94, 1.0, 1.0), emission_color=(0.85, 0.94, 1.0, 1.0), emission_strength=3.2)

    # Volumetric Aurora Borealis shader (Density=0, pure additive volumetric light rays!)
    def make_aurora_vol_mat(name, color_low, color_high, strength, seed_shift):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out_n = nt.nodes.new("ShaderNodeOutputMaterial")
        vol = nt.nodes.new("ShaderNodeVolumePrincipled")
        vol.inputs["Density"].default_value = 0.0

        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])

        # Vertical envelope: fade cleanly to 0 at bottom (0) and top (1)
        vramp = nt.nodes.new("ShaderNodeValToRGB")
        v0, v1 = vramp.color_ramp.elements[0], vramp.color_ramp.elements[1]
        v0.position, v0.color = 0.02, (0, 0, 0, 1)
        v1.position, v1.color = 0.95, (0, 0, 0, 1)
        vmid = vramp.color_ramp.elements.new(0.25)
        vmid.color = (1, 1, 1, 1)
        nt.links.new(sep.outputs["Z"], vramp.inputs["Fac"])

        # Horizontal curtain thickness taper (front/back Y fade inside slab)
        yramp = nt.nodes.new("ShaderNodeValToRGB")
        y0, y1 = yramp.color_ramp.elements[0], yramp.color_ramp.elements[1]
        y0.position, y0.color = 0.05, (0, 0, 0, 1)
        y1.position, y1.color = 0.95, (0, 0, 0, 1)
        ymid = yramp.color_ramp.elements.new(0.50)
        ymid.color = (1, 1, 1, 1)
        nt.links.new(sep.outputs["Y"], yramp.inputs["Fac"])

        # Tall vertical Aurora ray streaks via anisotropic Noise
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Location"].default_value = (seed_shift, 0.0, 0.0)
        mapping.inputs["Scale"].default_value = (14.0, 2.5, 0.8)
        nt.links.new(tc.outputs["Generated"], mapping.inputs["Vector"])

        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 2.6
        noise.inputs["Detail"].default_value = 4.0
        noise.inputs["Roughness"].default_value = 0.55
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

        nramp = nt.nodes.new("ShaderNodeValToRGB")
        nramp.color_ramp.elements[0].position = 0.36
        nramp.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1)
        nramp.color_ramp.elements[1].position = 0.78
        nramp.color_ramp.elements[1].color = (1, 1, 1, 1)
        nt.links.new(noise.outputs["Fac"], nramp.inputs["Fac"])

        m1 = nt.nodes.new("ShaderNodeMath")
        m1.operation = "MULTIPLY"
        nt.links.new(vramp.outputs["Color"], m1.inputs[0])
        nt.links.new(yramp.outputs["Color"], m1.inputs[1])

        m2 = nt.nodes.new("ShaderNodeMath")
        m2.operation = "MULTIPLY"
        nt.links.new(m1.outputs["Value"], m2.inputs[0])
        nt.links.new(nramp.outputs["Color"], m2.inputs[1])

        m3 = nt.nodes.new("ShaderNodeMath")
        m3.operation = "MULTIPLY"
        m3.inputs[1].default_value = strength
        nt.links.new(m2.outputs["Value"], m3.inputs[0])

        cramp = nt.nodes.new("ShaderNodeValToRGB")
        cramp.color_ramp.elements[0].position = 0.14
        cramp.color_ramp.elements[0].color = color_low
        cramp.color_ramp.elements[1].position = 0.78
        cramp.color_ramp.elements[1].color = color_high
        nt.links.new(sep.outputs["Z"], cramp.inputs["Fac"])

        nt.links.new(cramp.outputs["Color"], vol.inputs["Emission Color"])
        nt.links.new(m3.outputs["Value"], vol.inputs["Emission Strength"])
        nt.links.new(vol.outputs["Volume"], out_n.inputs["Volume"])
        return mat

    mat_a = make_aurora_vol_mat("AuroraVolCyan", (0.02, 0.96, 0.74, 1.0), (0.28, 0.22, 0.98, 1.0), 1.55, 0.0)
    mat_b = make_aurora_vol_mat("AuroraVolDeep", (0.04, 0.84, 0.94, 1.0), (0.36, 0.16, 0.92, 1.0), 1.05, 3.7)

    # Foreground craggy dark mountain ridge silhouette
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=96, y_subdivisions=64, size=24.0, location=(0, 2.2, -0.45))
    fg_ridge = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(fg_ridge.data)
    for v in bm.verts:
        valley = 0.48 + 0.12 * abs(v.co.x)
        h = (
            math.sin(v.co.x * 0.55) * 0.45
            + math.cos(v.co.y * 0.45) * 0.28
            + math.sin((v.co.x * 1.4 - v.co.y * 1.1)) * 0.16
            + math.cos(v.co.x * 2.8 + v.co.y * 2.1) * 0.05
        )
        v.co.z = h * valley - (max(0.0, -v.co.y - 3.5) * 0.22)
    bm.to_mesh(fg_ridge.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    fg_ridge.data.materials.append(obsidian)

    # Distant mountain wall behind Aurora
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=72, y_subdivisions=24, size=32.0, location=(0, -9.2, 0.1))
    bg_ridge = bpy.context.active_object
    bg_ridge.scale = (1.1, 0.45, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm2 = bmesh.new()
    bm2.from_mesh(bg_ridge.data)
    for v in bm2.verts:
        crest = math.sin(v.co.x * 0.35 + 0.8) * 1.15 + math.cos(v.co.x * 0.9) * 0.45 + math.sin(v.co.x * 2.1) * 0.18
        v.co.z = crest * 0.72 + 0.25
    bm2.to_mesh(bg_ridge.data)
    bm2.free()
    bpy.ops.object.shade_smooth()
    bg_ridge.data.materials.append(ridge_far)

    # Wavy volumetric Aurora Borealis slabs floating behind ridges
    for idx, (y_pos, z_pos, phase, mat) in enumerate((
        (-4.6, 2.15, 0.0, mat_a),
        (-6.4, 2.45, 1.7, mat_b),
    )):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, y_pos, z_pos))
        slab = bpy.context.active_object
        slab.name = f"AuroraVolSlab_{idx}"
        slab.scale = (19.0, 2.0, 3.6)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        sub = slab.modifiers.new(name="Subsurf", type="SUBSURF")
        sub.subdivision_type = "SIMPLE"
        sub.levels = 3
        sub.render_levels = 3
        bpy.ops.object.modifier_apply(modifier=sub.name)
        bm_v = bmesh.new()
        bm_v.from_mesh(slab.data)
        for v in bm_v.verts:
            v.co.y += math.sin(v.co.x * 0.45 + phase) * 1.25 + math.cos(v.co.x * 0.9 + phase) * 0.45
        bm_v.to_mesh(slab.data)
        bm_v.free()
        slab.data.materials.append(mat)

    # Natural scattered starfield specks
    import random
    rng = random.Random(42)
    for _ in range(55):
        sx = rng.uniform(-11.5, 11.5)
        sz = rng.uniform(1.8, 6.2)
        sy = rng.uniform(-14.5, -10.5)
        sr = rng.uniform(0.008, 0.018)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=sr, location=(sx, sy, sz))
        st = bpy.context.active_object
        st.data.materials.append(star_mat)

    add_area_light("AuroraTealGlow", (0.0, -4.5, 3.8), (0, 1.0, 0.2), energy=85, size=7.5, color=(0.14, 0.96, 0.84))
    add_area_light("VioletHigh", (-4.0, -6.5, 5.2), (0, 0, 1.0), energy=45, size=6.0, color=(0.42, 0.36, 1.0))
    setup_camera_target((0.0, 7.6, 1.45), (0.0, -3.5, 1.35), lens=36.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "showreel_hero.png")
    bpy.ops.render.render(write_still=True)


def render_div_lang():
    clear_scene()
    configure_cycles(samples=22)
    floor_mat = make_mat("DarkFloor", (0.015, 0.018, 0.025, 1.0), metallic=0.4, roughness=0.35)
    add_studio_floor(floor_mat)
    silicon = make_mat("SiliconBody", (0.035, 0.042, 0.056, 1.0), metallic=0.82, roughness=0.22, coat=0.5)
    alum = make_mat("AlumFin", (0.34, 0.37, 0.42, 1.0), metallic=0.95, roughness=0.26)
    orange_bus = make_mat("OrangeBus", (0.98, 0.37, 0.16, 1.0), metallic=0.1, roughness=0.2,
                          emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=6.0)
    amber_bus = make_mat("AmberBus", (1.0, 0.65, 0.25, 1.0), metallic=0.1, roughness=0.2,
                         emission_color=(1.0, 0.65, 0.25, 1.0), emission_strength=3.5)

    # Stepped compiler monolith & heatsink blades
    add_box("MonolithBase", (0, 0, 0.18), (3.4, 2.4, 0.36), silicon, bevel=0.04)
    add_box("MonolithCore", (0, 0, 0.68), (2.2, 1.5, 0.72), silicon, bevel=0.04)
    for i in range(11):
        x = -0.92 + i * 0.184
        add_box(f"Fin_{i}", (x, 0, 1.28), (0.045, 1.36, 0.56), alum, bevel=0.008)

    # Glowing VRA / AVX2 data bus traces
    for i, y in enumerate((-0.42, 0.0, 0.42)):
        m = orange_bus if i == 1 else amber_bus
        add_box(f"BusTrace_{i}", (0, y, 0.37), (3.6, 0.055, 0.04), m)
    add_torus("CompilerHalo", (0, 0, 1.25), 1.55, 0.018, orange_bus, rot=(math.radians(82), math.radians(14), 0))

    add_area_light("KeyWhite", (4.0, 4.0, 4.5), (0, 0, 0.9), energy=260, size=3.5, color=(0.88, 0.92, 1.0))
    add_area_light("RimOrange", (-4.2, -3.0, 2.8), (0, 0, 0.9), energy=340, size=2.5, color=(0.98, 0.38, 0.16))
    setup_camera_target((3.9, 4.1, 2.35), (0.0, 0.0, 0.85), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "div_lang.png")
    bpy.ops.render.render(write_still=True)


def render_bg_remover():
    clear_scene()
    configure_cycles(samples=24)
    floor_mat = make_mat("DarkFloor", (0.014, 0.017, 0.024, 1.0), metallic=0.35, roughness=0.32)
    add_studio_floor(floor_mat)
    marble = make_mat("MatteSculpture", (0.78, 0.77, 0.74, 1.0), metallic=0.05, roughness=0.38, coat=0.25)
    glass_slab = make_mat("DarkPrism", (0.09, 0.12, 0.16, 1.0), metallic=0.1, roughness=0.08, transmission=0.82)
    laser = make_mat("CutLaser", (0.98, 0.37, 0.16, 1.0), emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=6.5)

    # Smooth torus sculpture bisected by dark optical glass plane
    bpy.ops.mesh.primitive_torus_add(major_radius=0.82, minor_radius=0.28, major_segments=64, minor_segments=32,
                                     location=(0, 0, 1.15), rotation=(math.radians(58), math.radians(24), 0))
    obj = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(marble)

    add_box("OpticalMaskPlane", (0.18, 0, 1.15), (0.05, 2.8, 2.4), glass_slab, rot=(0, 0, math.radians(-18)), bevel=0.01)
    add_box("MaskEdgeGlow", (0.18, 0, 1.15), (0.065, 2.82, 0.025), laser, rot=(0, 0, math.radians(-18)))

    add_area_light("PurpleBack", (-3.2, -3.5, 3.0), (0, 0, 1.1), energy=260, size=3.0, color=(0.55, 0.32, 0.98))
    add_area_light("OrangeKey", (3.8, 3.2, 3.6), (0, 0, 1.1), energy=310, size=2.8, color=(0.98, 0.44, 0.22))
    setup_camera_target((3.5, 4.3, 1.85), (0.0, 0.0, 1.05), lens=45.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "bg_remover.png")
    bpy.ops.render.render(write_still=True)


def render_cafe_pos():
    clear_scene()
    configure_cycles(samples=22)
    floor_mat = make_mat("CounterSlate", (0.015, 0.018, 0.026, 1.0), metallic=0.25, roughness=0.4)
    add_studio_floor(floor_mat)
    chassis = make_mat("AlumBody", (0.14, 0.16, 0.19, 1.0), metallic=0.9, roughness=0.28)
    screen = make_mat("ScreenGlow", (0.06, 0.10, 0.16, 1.0), roughness=0.1,
                      emission_color=(0.12, 0.22, 0.34, 1.0), emission_strength=1.4)
    accent = make_mat("AccentNode", (0.98, 0.37, 0.16, 1.0),
                      emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.5)
    mint = make_mat("MintNode", (0.12, 0.85, 0.56, 1.0),
                    emission_color=(0.12, 0.85, 0.56, 1.0), emission_strength=3.0)

    # Stand & POS tablet with miniature emitted UI KPI bars
    add_box("StandFoot", (0, 0, 0.04), (1.1, 0.9, 0.08), chassis, bevel=0.02)
    add_box("StandNeck", (0, -0.18, 0.42), (0.28, 0.12, 0.78), chassis, rot=(math.radians(18), 0, 0), bevel=0.015)
    add_box("TabletFrame", (0, 0.06, 0.88), (1.95, 0.08, 1.28), chassis, rot=(math.radians(62), 0, 0), bevel=0.03)
    add_box("TabletDisplay", (0, 0.082, 0.92), (1.76, 0.015, 1.12), screen, rot=(math.radians(62), 0, 0))
    # Dashboard UI cards & live telemetry bars aligned on the angled screen
    tilted_rot = (math.radians(62), 0, 0)
    for k in range(4):
        bar_h = 0.22 + (k % 3) * 0.12
        kx = -0.58 + k * 0.26
        add_box(f"PosKpi_{k}", (kx, 0.10, 0.85), (0.14, 0.012, bar_h), accent if k == 2 else mint, rot=tilted_rot)
    add_box("PosHeaderLine", (0.0, 0.115, 1.15), (1.42, 0.010, 0.04), accent, rot=tilted_rot)
    add_box("PosOrderPanel", (0.45, 0.095, 0.86), (0.56, 0.012, 0.56), chassis, rot=tilted_rot, bevel=0.008)

    # 10 branch beacon nodes orbiting the POS terminal
    for i in range(10):
        ang = (i / 10.0) * math.pi * 2.0
        px = math.cos(ang) * 2.05
        py = math.sin(ang) * 1.45
        m = accent if i % 3 == 0 else mint
        add_box(f"Branch_{i}", (px, py, 0.16), (0.18, 0.18, 0.32), chassis, bevel=0.02)
        add_box(f"BranchLed_{i}", (px, py, 0.34), (0.10, 0.10, 0.04), m)

    add_area_light("WarmCafe", (3.5, 4.0, 4.2), (0, 0, 0.7), energy=260, size=3.2, color=(1.0, 0.88, 0.75))
    add_area_light("OrangeBack", (-3.5, -2.5, 2.5), (0, 0, 0.7), energy=240, size=2.5, color=(0.98, 0.38, 0.16))
    setup_camera_target((2.8, 4.6, 2.15), (0.0, 0.0, 0.65), lens=42.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "cafe_pos.png")
    bpy.ops.render.render(write_still=True)


def render_lintas_dl():
    clear_scene()
    configure_cycles(samples=22)
    floor_mat = make_mat("DarkFloor", (0.014, 0.017, 0.025, 1.0), metallic=0.35, roughness=0.36)
    add_studio_floor(floor_mat)
    titanium = make_mat("TitaniumCube", (0.16, 0.19, 0.24, 1.0), metallic=0.92, roughness=0.24)
    lane_mat = make_mat("FiberLane", (0.07, 0.11, 0.16, 1.0), metallic=0.5, roughness=0.25)
    sha_ring = make_mat("ShaRing", (0.98, 0.37, 0.16, 1.0),
                        emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=5.2)
    cyan_pulse = make_mat("CyanPulse", (0.24, 0.88, 0.96, 1.0),
                          emission_color=(0.24, 0.88, 0.96, 1.0), emission_strength=4.0)

    # Central verified archive block + SHA-256 verification halos
    add_box("CoreArchive", (0, 0, 0.95), (1.35, 1.35, 1.35), titanium, rot=(0.2, 0.15, math.radians(32)), bevel=0.06)
    add_torus("HashRingA", (0, 0, 0.95), 1.35, 0.022, sha_ring, rot=(math.radians(72), 0.3, 0))
    add_torus("HashRingB", (0, 0, 0.95), 1.65, 0.014, cyan_pulse, rot=(math.radians(-68), -0.25, 0.3))

    # 8 parallel high-speed download conduits converging into core
    for i in range(8):
        x = -1.75 + i * 0.50
        add_box(f"Conduit_{i}", (x, -1.8, 0.16 + (i % 2) * 0.08), (0.09, 3.2, 0.07), lane_mat, bevel=0.01)
        add_box(f"Pulse_{i}", (x, -0.95 - (i % 3) * 0.45, 0.22 + (i % 2) * 0.08), (0.07, 0.36, 0.03),
                sha_ring if i % 2 == 0 else cyan_pulse)

    add_area_light("CoolKey", (4.2, 3.8, 4.0), (0, 0, 0.9), energy=260, size=3.4, color=(0.78, 0.90, 1.0))
    add_area_light("WarmRim", (-3.8, -3.2, 2.4), (0, 0, 0.9), energy=280, size=2.6, color=(0.98, 0.37, 0.16))
    setup_camera_target((3.6, 4.2, 2.25), (0.0, -0.2, 0.85), lens=42.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "lintas_dl.png")
    bpy.ops.render.render(write_still=True)


def render_nusaforge():
    clear_scene()
    configure_cycles(samples=22)
    floor_mat = make_mat("MirrorDark", (0.012, 0.015, 0.022, 1.0), metallic=0.6, roughness=0.22)
    add_studio_floor(floor_mat)
    gold = make_mat("NusaBrass", (0.82, 0.62, 0.26, 1.0), metallic=0.95, roughness=0.24)
    obsidian = make_mat("NusaObsidian", (0.04, 0.048, 0.065, 1.0), metallic=0.75, roughness=0.3)
    glow = make_mat("NusaCore", (0.98, 0.37, 0.16, 1.0),
                    emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.8)

    # Nusantara diamond lattice + AI multi-agent floating shards
    for r in range(3):
        sz = 1.9 - r * 0.52
        add_box(f"DiamondOuter_{r}", (0, 0, 0.85 + r * 0.22), (sz, sz, 0.08),
                gold if r == 1 else obsidian, rot=(0, 0, math.radians(45 + r * 15)), bevel=0.025)
    add_box("CenterPrism", (0, 0, 1.35), (0.52, 0.52, 0.52), glow,
            rot=(math.radians(35), math.radians(45), 0), bevel=0.04)
    add_torus("AgentRing", (0, 0, 1.35), 1.42, 0.02, gold, rot=(math.radians(80), 0.25, 0))

    add_area_light("GoldKey", (3.8, 3.8, 4.2), (0, 0, 1.0), energy=280, size=3.2, color=(1.0, 0.86, 0.66))
    add_area_light("OrangeRim", (-3.5, -3.5, 2.2), (0, 0, 1.0), energy=250, size=2.4, color=(0.98, 0.38, 0.16))
    setup_camera_target((3.5, 4.4, 2.4), (0.0, 0.0, 1.05), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "nusaforge.png")
    bpy.ops.render.render(write_still=True)


def render_client_web():
    clear_scene()
    configure_cycles(samples=22)
    floor_mat = make_mat("StudioMatte", (0.015, 0.018, 0.026, 1.0), metallic=0.25, roughness=0.45)
    add_studio_floor(floor_mat)
    slab_dark = make_mat("SlabDark", (0.055, 0.065, 0.082, 1.0), metallic=0.72, roughness=0.26, coat=0.45)
    coffee_bronze = make_mat("CoffeeBronze", (0.55, 0.32, 0.16, 1.0), metallic=0.85, roughness=0.30)
    cream = make_mat("CreamStone", (0.88, 0.85, 0.78, 1.0), metallic=0.05, roughness=0.42)
    dot_accent = make_mat("WebDot", (0.98, 0.37, 0.16, 1.0),
                          emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.5)

    # 3 stepped editorial web viewport slabs
    configs = [
        ((-1.25, -0.45, 0.92), (1.7, 0.08, 1.15), (0, 0, math.radians(-16)), coffee_bronze),
        ((0.0, 0.0, 1.12), (2.15, 0.09, 1.38), (0, 0, math.radians(-6)), slab_dark),
        ((1.35, 0.42, 0.85), (1.55, 0.08, 1.05), (0, 0, math.radians(10)), cream),
    ]
    for idx, (loc, sz, rot, mat) in enumerate(configs):
        add_box(f"ViewportSlab_{idx}", loc, sz, mat, rot=rot, bevel=0.03)
    add_box("ActiveHeaderAccent", (-0.55, -0.06, 1.56), (0.85, 0.02, 0.06), dot_accent, rot=(0, 0, math.radians(-6)))

    add_area_light("WarmEditorial", (3.6, 4.4, 3.8), (0, 0, 1.0), energy=290, size=3.4, color=(1.0, 0.89, 0.78))
    add_area_light("BackRim", (-3.2, -3.4, 2.8), (0, 0, 1.0), energy=240, size=2.6, color=(0.98, 0.40, 0.18))
    setup_camera_target((2.9, 4.9, 1.85), (0.0, 0.0, 1.0), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "client_web.png")
    bpy.ops.render.render(write_still=True)


def render_commerce_3d():
    clear_scene()
    configure_cycles(samples=24)
    floor_mat = make_mat("PodiumFloor", (0.014, 0.017, 0.024, 1.0), metallic=0.25, roughness=0.45)
    add_studio_floor(floor_mat)
    podium = make_mat("PodiumStone", (0.04, 0.045, 0.058, 1.0), metallic=0.3, roughness=0.55)
    body_blk = make_mat("ProductMatte", (0.08, 0.09, 0.11, 1.0), metallic=0.55, roughness=0.32, coat=0.4)
    copper = make_mat("ProductCopper", (0.98, 0.37, 0.16, 1.0), metallic=0.88, roughness=0.26)
    cream = make_mat("ProductCeramic", (0.86, 0.84, 0.80, 1.0), metallic=0.02, roughness=0.28, coat=0.6)

    # Sleek modular acoustic speaker / furniture product centerpiece on stepped plinth
    add_cyl("Plinth", (0, 0, 0.14), 1.45, 0.28, podium, segs=48)
    add_cyl("SpeakerBody", (0, 0, 0.92), 0.56, 1.28, body_blk, segs=40)
    add_torus("WooferBezel", (0, 0.54, 1.02), 0.32, 0.032, copper, rot=(math.pi / 2, 0, 0))
    add_cyl("CeramicDome", (0, 0, 1.62), 0.46, 0.14, cream, segs=36)
    add_torus("ConfiguratorOrbit", (0, 0, 0.92), 1.15, 0.012, copper, rot=(math.radians(78), 0, 0))

    add_area_light("StudioSoft", (3.8, 3.8, 4.0), (0, 0, 0.9), energy=280, size=3.5, color=(0.95, 0.95, 1.0))
    add_area_light("RimWarm", (-3.5, -3.0, 2.5), (0, 0, 0.9), energy=260, size=2.4, color=(0.98, 0.39, 0.16))
    setup_camera_target((3.2, 4.4, 2.05), (0.0, 0.0, 0.92), lens=45.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "commerce_3d.png")
    bpy.ops.render.render(write_still=True)


def render_deutschplayer():
    clear_scene()
    configure_cycles(res_x=960, res_y=540, samples=24)
    floor_mat = make_mat("PlayerFloor", (0.012, 0.015, 0.022, 1.0), metallic=0.4, roughness=0.32)
    add_studio_floor(floor_mat)
    bezel = make_mat("PlayerBezel", (0.055, 0.064, 0.082, 1.0), metallic=0.84, roughness=0.26, coat=0.3)
    canvas_dark = make_mat("PlayerScreen", (0.025, 0.034, 0.052, 1.0), metallic=0.1, roughness=0.18)
    de_line = make_mat("SubtitleDE", (0.24, 0.90, 0.84, 1.0),
                       emission_color=(0.24, 0.90, 0.84, 1.0), emission_strength=4.2)
    id_line = make_mat("SubtitleID", (0.98, 0.37, 0.16, 1.0),
                       emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.6)

    # Cinema display slab + dual DE/ID subtitle tracks + GPU Whisper waveform bars
    add_box("CinemaMonitor", (0, 0, 1.15), (2.55, 0.09, 1.48), bezel, bevel=0.03)
    add_box("CinemaViewport", (0, -0.048, 1.15), (2.36, 0.012, 1.32), canvas_dark)
    add_box("SubTrackDE", (0, -0.065, 0.78), (1.65, 0.018, 0.08), de_line, bevel=0.006)
    add_box("SubTrackID", (0, -0.065, 0.64), (1.32, 0.018, 0.06), id_line, bevel=0.006)

    for i in range(15):
        bx = -1.12 + i * 0.16
        bh = 0.14 + abs(math.sin(i * 0.72)) * 0.42
        add_box(f"WaveBar_{i}", (bx, -0.065, 1.24), (0.055, 0.02, bh),
                id_line if i % 4 == 0 else de_line, bevel=0.005)
    add_torus("WhisperHalo", (0, 0.12, 1.15), 1.45, 0.016, id_line, rot=(math.radians(78), 0.12, 0), maj_seg=52, min_seg=14)

    add_area_light("CoolKey", (3.6, -4.0, 3.8), (0, 0, 1.1), energy=260, size=3.4, color=(0.76, 0.92, 1.0))
    add_area_light("WarmRim", (-3.5, 3.0, 2.5), (0, 0, 1.1), energy=260, size=2.5, color=(0.98, 0.38, 0.16))
    setup_camera_target((2.2, -4.6, 1.75), (0.0, 0.0, 1.05), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "deutschplayer.png")
    bpy.ops.render.render(write_still=True)


def render_edge_srs_dark():
    clear_scene()
    configure_cycles(res_x=960, res_y=540, samples=22)
    floor_mat = make_mat("SrsFloor", (0.012, 0.015, 0.022, 1.0), metallic=0.45, roughness=0.30)
    add_studio_floor(floor_mat)
    slab_dark = make_mat("SrsSlab", (0.045, 0.056, 0.075, 1.0), metallic=0.78, roughness=0.22, coat=0.4)
    glass_slab = make_mat("SrsGlass", (0.07, 0.11, 0.16, 1.0), metallic=0.1, roughness=0.10, transmission=0.75)
    cyan_bus = make_mat("SrsCyan", (0.18, 0.90, 0.86, 1.0),
                        emission_color=(0.18, 0.90, 0.86, 1.0), emission_strength=4.2)
    orange_bus = make_mat("SrsOrange", (0.98, 0.37, 0.16, 1.0),
                          emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.8)

    # 3 stacked relational D1 storage tiers connected by glowing index spines
    for tier, z in enumerate((0.36, 0.92, 1.48)):
        mat = glass_slab if tier == 1 else slab_dark
        add_box(f"D1Tier_{tier}", (0, 0, z), (2.2 - tier * 0.18, 1.5 - tier * 0.12, 0.16), mat, bevel=0.025)
    for px, py, m in ((-0.65, -0.38, cyan_bus), (0.65, -0.38, orange_bus), (-0.65, 0.38, orange_bus), (0.65, 0.38, cyan_bus)):
        add_cyl(f"Spine_{px}_{py}", (px, py, 0.92), 0.032, 1.32, m, segs=20)
    add_torus("EdgeIndexHalo", (0, 0, 0.92), 1.58, 0.016, orange_bus, rot=(math.radians(78), 0.14, 0), maj_seg=52, min_seg=14)

    add_area_light("CoolKey", (3.6, -4.0, 4.0), (0, 0, 0.9), energy=260, size=3.4, color=(0.76, 0.92, 1.0))
    add_area_light("OrangeRim", (-3.5, 3.2, 2.5), (0, 0, 0.9), energy=260, size=2.5, color=(0.98, 0.38, 0.16))
    setup_camera_target((3.2, -4.1, 2.05), (0.0, 0.0, 0.88), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "edge_srs_dark.png")
    bpy.ops.render.render(write_still=True)


def render_healthcare_emr():
    clear_scene()
    configure_cycles(res_x=960, res_y=540, samples=22)
    floor_mat = make_mat("EmrFloor", (0.012, 0.015, 0.022, 1.0), metallic=0.35, roughness=0.34)
    add_studio_floor(floor_mat)
    chassis = make_mat("EmrBody", (0.055, 0.065, 0.084, 1.0), metallic=0.82, roughness=0.25, coat=0.3)
    emr_glass = make_mat("EmrGlass", (0.03, 0.05, 0.07, 1.0), metallic=0.1, roughness=0.14)
    mint_vital = make_mat("EmrMint", (0.14, 0.88, 0.58, 1.0),
                          emission_color=(0.14, 0.88, 0.58, 1.0), emission_strength=4.2)
    coral_accent = make_mat("EmrCoral", (0.98, 0.37, 0.16, 1.0),
                            emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.5)

    # Dark clinic EMR console + sculpted cross emblem + vitals telemetry halo
    add_box("EmrBase", (0, 0, 0.08), (1.7, 1.1, 0.16), chassis, bevel=0.025)
    add_box("EmrScreenSlab", (0, -0.05, 1.06), (2.25, 0.09, 1.38), chassis, rot=(math.radians(-10), 0, 0), bevel=0.03)
    add_box("EmrViewport", (0, -0.095, 1.06), (2.06, 0.015, 1.20), emr_glass, rot=(math.radians(-10), 0, 0))
    # Minimalist cross & waveform pills on glass front
    add_box("CrossV", (-0.58, -0.115, 1.14), (0.12, 0.02, 0.42), mint_vital, rot=(math.radians(-10), 0, 0), bevel=0.008)
    add_box("CrossH", (-0.58, -0.115, 1.14), (0.42, 0.02, 0.12), mint_vital, rot=(math.radians(-10), 0, 0), bevel=0.008)
    for k in range(5):
        bh = 0.14 + (k % 3) * 0.14
        add_box(f"RxRow_{k}", (0.28, -0.112, 1.32 - k * 0.14), (0.86 - k * 0.08, 0.018, 0.045),
                coral_accent if k == 0 else mint_vital, rot=(math.radians(-10), 0, 0), bevel=0.005)
    add_torus("VitalsHalo", (0, 0.14, 1.06), 1.48, 0.016, coral_accent, rot=(math.radians(74), 0.18, 0), maj_seg=52, min_seg=14)

    add_area_light("CoolKey", (3.5, -4.2, 3.8), (0, 0, 1.0), energy=260, size=3.4, color=(0.78, 0.94, 0.95))
    add_area_light("WarmRim", (-3.6, 3.0, 2.4), (0, 0, 1.0), energy=240, size=2.4, color=(0.98, 0.38, 0.16))
    setup_camera_target((2.3, -4.4, 1.78), (0.0, 0.0, 0.98), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "healthcare_emr.png")
    bpy.ops.render.render(write_still=True)


def render_ai_automation():
    clear_scene()
    configure_cycles(res_x=960, res_y=540, samples=22)
    floor_mat = make_mat("AiFloor", (0.012, 0.015, 0.022, 1.0), metallic=0.45, roughness=0.28)
    add_studio_floor(floor_mat)
    node_dark = make_mat("AiNode", (0.05, 0.058, 0.078, 1.0), metallic=0.85, roughness=0.24, coat=0.35)
    orange_edge = make_mat("AiOrange", (0.98, 0.37, 0.16, 1.0),
                           emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.8)
    cyan_edge = make_mat("AiCyan", (0.20, 0.90, 0.92, 1.0),
                         emission_color=(0.20, 0.90, 0.92, 1.0), emission_strength=3.8)

    # Central AI agent core + 6 orbiting n8n/RAG hexagonal pillars + linking ring
    add_cyl("AgentCore", (0, 0, 1.05), 0.42, 1.05, node_dark, segs=6)
    add_torus("CoreOrbit", (0, 0, 1.05), 0.62, 0.018, orange_edge, rot=(math.radians(80), 0.22, 0), maj_seg=52, min_seg=14)
    add_torus("OuterWorkflowRing", (0, 0, 0.72), 1.65, 0.014, cyan_edge, rot=(math.radians(88), 0, 0), maj_seg=64, min_seg=12)

    for i in range(6):
        ang = (i / 6.0) * math.pi * 2.0
        px = math.cos(ang) * 1.65
        py = math.sin(ang) * 1.65
        h_node = 0.55 + (i % 2) * 0.28
        add_cyl(f"WorkflowNode_{i}", (px, py, h_node * 0.5 + 0.18), 0.24, h_node, node_dark, segs=6)
        add_cyl(f"WorkflowCap_{i}", (px, py, h_node + 0.20), 0.14, 0.03, orange_edge if i % 2 == 0 else cyan_edge, segs=6)

    add_area_light("CoolTop", (3.6, -3.8, 4.2), (0, 0, 0.9), energy=260, size=3.5, color=(0.82, 0.90, 1.0))
    add_area_light("OrangeBack", (-3.6, 3.2, 2.4), (0, 0, 0.9), energy=270, size=2.6, color=(0.98, 0.37, 0.16))
    setup_camera_target((3.2, -4.1, 2.25), (0.0, 0.0, 0.85), lens=42.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "ai_automation.png")
    bpy.ops.render.render(write_still=True)


def render_fintech_saas():
    clear_scene()
    configure_cycles(res_x=960, res_y=540, samples=22)
    floor_mat = make_mat("FinFloor", (0.012, 0.015, 0.022, 1.0), metallic=0.5, roughness=0.26)
    add_studio_floor(floor_mat)
    obsidian = make_mat("FinObsidian", (0.04, 0.048, 0.064, 1.0), metallic=0.82, roughness=0.25, coat=0.4)
    brass = make_mat("FinBrass", (0.84, 0.64, 0.28, 1.0), metallic=0.95, roughness=0.22)
    orange_bar = make_mat("FinOrange", (0.98, 0.37, 0.16, 1.0),
                          emission_color=(0.98, 0.37, 0.16, 1.0), emission_strength=4.5)
    mint_bar = make_mat("FinMint", (0.16, 0.86, 0.62, 1.0),
                        emission_color=(0.16, 0.86, 0.62, 1.0), emission_strength=3.6)

    # Stepped multi-tenant ledger cards & ascending revenue telemetry pillars
    add_box("LedgerBack", (-0.55, 0.28, 0.98), (1.75, 0.08, 1.12), obsidian, rot=(0, 0, math.radians(14)), bevel=0.025)
    add_box("LedgerFront", (0.28, -0.18, 0.92), (1.85, 0.09, 1.18), obsidian, rot=(0, 0, math.radians(-8)), bevel=0.025)
    add_box("BrassChip", (-0.28, -0.24, 1.16), (0.32, 0.025, 0.22), brass, rot=(0, 0, math.radians(-8)), bevel=0.012)
    add_box("StripeLine", (0.28, -0.24, 0.62), (1.35, 0.02, 0.045), orange_bar, rot=(0, 0, math.radians(-8)))

    for k in range(5):
        kx = 0.95 + k * 0.22
        kh = 0.28 + k * 0.22
        add_box(f"MetricCol_{k}", (kx, -0.45 + k * 0.12, kh * 0.5), (0.12, 0.12, kh),
                orange_bar if k == 4 else mint_bar, bevel=0.012)

    add_area_light("GoldKey", (3.8, -3.6, 4.0), (0, 0, 0.9), energy=260, size=3.4, color=(1.0, 0.88, 0.72))
    add_area_light("OrangeRim", (-3.4, 3.0, 2.2), (0, 0, 0.9), energy=240, size=2.4, color=(0.98, 0.37, 0.16))
    setup_camera_target((2.6, -4.4, 1.95), (0.1, 0.0, 0.88), lens=44.0)

    bpy.context.scene.render.filepath = os.path.join(RENDERS_DIR, "fintech_saas.png")
    bpy.ops.render.render(write_still=True)


def main():
    build_gantry_rail_glb()
    build_gantry_arm_glb()
    build_featured_screen_glb()
    build_vault_card_glb()
    print("[Blender] Exported gantry_rail.glb, gantry_arm.glb, featured_screen.glb, and vault_card.glb.")


if __name__ == "__main__":
    main()
