"""
Build and Cycles-bake the real 3D Timeless Reading Nook in Blender 4.0.
Outputs:
  - public/models/v1/nook-room.glb   (baked architecture + furniture, clean Y-up glTF)
  - public/art/variations/v1-render-check.jpg (seated camera check render)
  - public/art/variations/v1-shelf-check.jpg  (bookshelf camera check render)

Coordinate conventions in Blender (Z-up):
  X: -3.2 (left bookcase wall) to +3.2 (right fireplace wall)
  Y: -2.6 (behind chair) to +3.0 (back wall with door, sideboard & Gothic window)
  Z: 0.0 (floor) to 3.6 (coffered ceiling)
Three.js glTF mapping: (x, y, z)_three = (x, z, -y)_blender.
"""
import math
import os
import json
import bpy
import bmesh
from mathutils import Vector, Euler

ROOT = "/home/antigravity/quillwalk-frontend-lab"
TEX_WALNUT = os.path.join(ROOT, "public/art/variations/walnut-matte.jpg")
TEX_VELVET = os.path.join(ROOT, "public/art/variations/velvet-drapes.jpg")
TEX_RUG = os.path.join(ROOT, "public/art/variations/persian-rug.jpg")
TEX_STONE = os.path.join(ROOT, "public/art/variations/carved-stone.jpg")
TEX_BRICK = os.path.join(ROOT, "public/art/variations/hearth-brick.jpg")
OUT_GLB = os.path.join(ROOT, "public/models/v1/nook-room.glb")
OUT_CHECK_SEAT = os.path.join(ROOT, "public/art/variations/v1-render-check.jpg")
OUT_CHECK_SHELF = os.path.join(ROOT, "public/art/variations/v1-shelf-check.jpg")
OUT_BAKE_TEX = os.path.join(ROOT, "scripts/nook_baked_2k.jpg")
OUT_MANIFEST = os.path.join(ROOT, "src/features/v1/roomGeometry.json")

# Reset scene cleanly
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.05
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 1
scene.cycles.transmission_bounces = 0
scene.cycles.volume_bounces = 0
scene.cycles.sample_clamp_direct = 8.0
scene.cycles.sample_clamp_indirect = 2.5
scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
scene.view_settings.exposure = 0.25

# Dark night world ambient
world = bpy.data.worlds.new("NookWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.015, 0.02, 0.035, 1.0)
bg.inputs[1].default_value = 0.25

# ---------------------------------------------------------------------------
# Materials (Photorealistic matte PBR textures)
# ---------------------------------------------------------------------------
img_walnut = bpy.data.images.load(TEX_WALNUT)
img_velvet = bpy.data.images.load(TEX_VELVET)
img_rug = bpy.data.images.load(TEX_RUG)


def make_wood_mat(name, tint=(0.76, 0.56, 0.42), roughness=0.62, scale=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.02
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img_walnut
    tex.extension = "REPEAT"
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    m["tint"] = list(tint)
    return m


def make_solid_mat(name, color, roughness=0.5, metallic=0.0, bump_str=0.04, noise_scale=18.0, emission=None, emission_strength=0.0):
    del bump_str, noise_scale
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def make_rug_mat():
    m = bpy.data.materials.new("PersianRug")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.92
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img_rug
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def make_textured_mat(name, img, roughness=0.82, scale=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.01
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "REPEAT"
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


img_stone = bpy.data.images.load(TEX_STONE)
img_brick = bpy.data.images.load(TEX_BRICK)

MAT_WALNUT = make_wood_mat("WalnutMain", tint=(0.68, 0.48, 0.35), roughness=0.64, scale=0.75)
MAT_WALNUT_DARK = make_wood_mat("WalnutDark", tint=(0.45, 0.30, 0.20), roughness=0.66, scale=0.85)
MAT_WALNUT_TRIM = make_wood_mat("WalnutTrim", tint=(0.78, 0.56, 0.38), roughness=0.52, scale=1.05)
MAT_FLOOR = make_wood_mat("OakFloor", tint=(0.52, 0.36, 0.24), roughness=0.46, scale=0.6)
MAT_STONE = make_textured_mat("Limestone", img_stone, roughness=0.86, scale=1.5)
MAT_BRICK = make_textured_mat("FireboxBrick", img_brick, roughness=0.95, scale=2.2)
MAT_BRASS = make_solid_mat("AntiqueBrass", (0.72, 0.54, 0.24), roughness=0.34, metallic=0.88, bump_str=0.02)
MAT_LEATHER_GREEN = make_solid_mat("DeskLeather", (0.028, 0.088, 0.052), roughness=0.64, bump_str=0.06, noise_scale=60.0)
MAT_VELVET = make_textured_mat("VelvetGreen", img_velvet, roughness=0.92, scale=1.0)
MAT_ARMCHAIR = make_solid_mat("LeatherOxblood", (0.22, 0.085, 0.068), roughness=0.48, bump_str=0.08, noise_scale=38.0)
MAT_SHADE = make_solid_mat("LampShade", (0.94, 0.80, 0.54), roughness=0.68, emission=(1.0, 0.78, 0.46), emission_strength=0.95)
MAT_RUG = make_rug_mat()

# Collections: static baked shell vs dynamic/separate interactive nodes
col_static = bpy.data.collections.new("RoomStatic")
scene.collection.children.link(col_static)
col_dynamic = bpy.data.collections.new("RoomDynamic")
scene.collection.children.link(col_dynamic)


def add_box(name, center, size, mat, bevel=0.008, coll=col_static):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0 and min(size) > bevel * 3:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def add_cyl(name, center, radius, depth, mat, rot=(0, 0, 0), segs=24, coll=col_static):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot)
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def add_wainscot_panel(name, x, y, z, w, h, axis="Y", mat_frame=MAT_WALNUT_TRIM, mat_in=MAT_WALNUT_DARK):
    """Architectural raised molding panel on wall."""
    d = 0.028
    if axis == "Y":  # wall normal along -Y (back wall)
        add_box(f"{name}_out", (x, y - d / 2, z), (w, d, h), mat_frame, bevel=0.006)
        add_box(f"{name}_in", (x, y - d - 0.006, z), (w - 0.11, 0.016, h - 0.11), mat_in, bevel=0.005)
    elif axis == "X_POS":  # right wall (normal -X)
        add_box(f"{name}_out", (x - d / 2, y, z), (d, w, h), mat_frame, bevel=0.006)
        add_box(f"{name}_in", (x - d - 0.006, y, z), (0.016, w - 0.11, h - 0.11), mat_in, bevel=0.005)


# ===========================================================================
# 1. FLOOR, RUG & COFFERED CEILING
# ===========================================================================
add_box("Floor", (0.0, 0.2, -0.05), (6.6, 5.8, 0.1), MAT_FLOOR, bevel=0.0)

# Persian Rug with proper 0..1 planar UVs (placed in dynamic or kept clean)
bm_rug = bmesh.new()
v0 = bm_rug.verts.new((-1.95, -1.05, 0.009))
v1 = bm_rug.verts.new((1.95, -1.05, 0.009))
v2 = bm_rug.verts.new((1.95, 1.85, 0.009))
v3 = bm_rug.verts.new((-1.95, 1.85, 0.009))
f = bm_rug.faces.new((v0, v1, v2, v3))
uv_layer = bm_rug.loops.layers.uv.new("UVMap")
uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
for loop, uv in zip(f.loops, uvs):
    loop[uv_layer].uv = uv
mesh_rug = bpy.data.meshes.new("PersianRug")
bm_rug.to_mesh(mesh_rug)
bm_rug.free()
obj_rug = bpy.data.objects.new("PersianRug", mesh_rug)
obj_rug.data.materials.append(MAT_RUG)
col_dynamic.objects.link(obj_rug)

# Ceiling slab + 3x3 coffered beams
add_box("CeilingSlab", (0.0, 0.2, 3.62), (6.6, 5.8, 0.12), MAT_WALNUT_DARK, bevel=0.0)
for bx in (-3.1, -1.1, 1.1, 3.1):
    add_box(f"BeamX_{bx}", (bx, 0.2, 3.48), (0.24, 5.7, 0.20), MAT_WALNUT, bevel=0.01)
for by in (-2.5, -0.7, 1.1, 2.92):
    add_box(f"BeamY_{by}", (0.0, by, 3.48), (6.4, 0.24, 0.20), MAT_WALNUT, bevel=0.01)
# Crown molding perimeter
add_box("CrownBack", (0.0, 2.95, 3.36), (6.4, 0.14, 0.10), MAT_WALNUT_TRIM, bevel=0.01)
add_box("CrownRight", (3.15, 0.2, 3.36), (0.14, 5.6, 0.10), MAT_WALNUT_TRIM, bevel=0.01)
add_box("CrownLeft", (-3.15, 0.2, 3.36), (0.14, 5.6, 0.10), MAT_WALNUT_TRIM, bevel=0.01)

# Hanging Brass & Frosted-Amber Chandelier at (0, 0.35, 3.55) — raised slightly so it frames cleanly
add_cyl("ChandelierPlate", (0.0, 0.35, 3.53), 0.18, 0.04, MAT_BRASS)
add_cyl("ChandelierRod", (0.0, 0.35, 3.30), 0.014, 0.46, MAT_BRASS)
add_cyl("ChandelierRim", (0.0, 0.35, 3.08), 0.26, 0.036, MAT_BRASS)
# Frosted glass bowl (half sphere)
bm_bowl = bmesh.new()
bmesh.ops.create_uvsphere(bm_bowl, u_segments=28, v_segments=14, radius=0.23)
for v in list(bm_bowl.verts):
    if v.co.z > 0.02:
        bm_bowl.verts.remove(v)
mesh_bowl = bpy.data.meshes.new("ChandelierBowl")
bm_bowl.to_mesh(mesh_bowl)
bm_bowl.free()
obj_bowl = bpy.data.objects.new("ChandelierBowl", mesh_bowl)
obj_bowl.location = Vector((0.0, 0.35, 3.08))
obj_bowl.data.materials.append(MAT_SHADE)
col_dynamic.objects.link(obj_bowl)

# ===========================================================================
# 2. BACK WALL (Y = 3.0) WITH REAL OPEN GOTHIC WINDOW, DOOR & SIDEBOARD
# ===========================================================================
# Window opening: X from +0.35 to +1.75 (center 1.05, width 1.40), Z from 0.65 to 2.85 (height 2.20)
add_box("BackWallLeft", (-1.425, 3.05, 1.8), (3.55, 0.16, 3.65), MAT_WALNUT, bevel=0.0)
add_box("BackWallRight", (2.475, 3.05, 1.8), (1.45, 0.16, 3.65), MAT_WALNUT, bevel=0.0)
add_box("BackWallUnderWin", (1.05, 3.05, 0.325), (1.42, 0.16, 0.65), MAT_WALNUT, bevel=0.0)
add_box("BackWallOverWin", (1.05, 3.05, 3.225), (1.42, 0.16, 0.75), MAT_WALNUT, bevel=0.0)
# Front wall behind chair (so 360 look-around has no holes)
add_box("FrontWall", (0.0, -2.65, 1.8), (6.6, 0.16, 3.65), MAT_WALNUT_DARK, bevel=0.0)

# Baseboard & dado rail on back wall
add_box("BaseBackL", (-1.425, 2.96, 0.08), (3.55, 0.04, 0.16), MAT_WALNUT_TRIM, bevel=0.006)
add_box("BaseBackR", (2.475, 2.96, 0.08), (1.45, 0.04, 0.16), MAT_WALNUT_TRIM, bevel=0.006)
add_box("DadoBackMid", (-0.35, 2.96, 0.88), (1.4, 0.04, 0.05), MAT_WALNUT_TRIM, bevel=0.005)
add_wainscot_panel("BackPanelMidTop", -0.35, 2.97, 2.1, 1.05, 1.85, axis="Y")
add_wainscot_panel("BackPanelRight", 2.48, 2.97, 2.0, 0.92, 1.85, axis="Y")
add_wainscot_panel("BackPanelUnderWin", 1.05, 2.97, 0.36, 1.18, 0.42, axis="Y")

# Carved Entrance Door at X = -1.55, Y = 2.95
add_box("DoorFrameL", (-2.06, 2.93, 1.25), (0.10, 0.10, 2.50), MAT_WALNUT_TRIM, bevel=0.008)
add_box("DoorFrameR", (-1.04, 2.93, 1.25), (0.10, 0.10, 2.50), MAT_WALNUT_TRIM, bevel=0.008)
add_box("DoorLint", (-1.55, 2.92, 2.54), (1.20, 0.12, 0.14), MAT_WALNUT_TRIM, bevel=0.01)
add_box("DoorLeaf", (-1.55, 2.96, 1.22), (0.94, 0.06, 2.44), MAT_WALNUT_DARK, bevel=0.006)
add_wainscot_panel("DoorP1", -1.55, 2.93, 1.85, 0.68, 0.86, axis="Y")
add_wainscot_panel("DoorP2", -1.55, 2.93, 0.72, 0.68, 0.86, axis="Y")
add_box("DoorPlate", (-1.16, 2.92, 1.05), (0.045, 0.015, 0.16), MAT_BRASS, bevel=0.003)
add_cyl("DoorHandle", (-1.16, 2.88, 1.05), 0.016, 0.08, MAT_BRASS, rot=(math.pi / 2, 0, 0))

# Walnut Sideboard at X = -0.35, Y = 2.68 (top at Z = 0.84)
add_box("SideboardBody", (-0.35, 2.68, 0.41), (1.14, 0.50, 0.80), MAT_WALNUT, bevel=0.008)
add_box("SideboardTop", (-0.35, 2.66, 0.825), (1.22, 0.55, 0.035), MAT_WALNUT_TRIM, bevel=0.007)
add_box("SideboardDoorL", (-0.63, 2.42, 0.40), (0.48, 0.025, 0.62), MAT_WALNUT_DARK, bevel=0.005)
add_box("SideboardDoorR", (-0.07, 2.42, 0.40), (0.48, 0.025, 0.62), MAT_WALNUT_DARK, bevel=0.005)
add_cyl("SideboardKnobL", (-0.43, 2.40, 0.42), 0.015, 0.025, MAT_BRASS, rot=(math.pi / 2, 0, 0))
add_cyl("SideboardKnobR", (-0.27, 2.40, 0.42), 0.015, 0.025, MAT_BRASS, rot=(math.pi / 2, 0, 0))

# Gothic Mullioned Window Surround & Bars (X = 0.35..1.75, Z = 0.65..2.85, Y = 3.0)
add_box("WinSill", (1.05, 2.92, 0.65), (1.56, 0.28, 0.06), MAT_WALNUT_TRIM, bevel=0.008)
add_box("WinJambL", (0.35, 3.02, 1.75), (0.09, 0.22, 2.22), MAT_WALNUT_TRIM, bevel=0.006)
add_box("WinJambR", (1.75, 3.02, 1.75), (0.09, 0.22, 2.22), MAT_WALNUT_TRIM, bevel=0.006)
add_box("WinHead", (1.05, 3.02, 2.86), (1.50, 0.22, 0.10), MAT_WALNUT_TRIM, bevel=0.008)
# Vertical mullions & horizontal transoms
for mx in (0.70, 1.05, 1.40):
    add_box(f"WinMulV_{mx}", (mx, 3.03, 1.75), (0.028, 0.048, 2.18), MAT_WALNUT_DARK, bevel=0.003)
for mz in (1.15, 1.65, 2.15, 2.52):
    add_box(f"WinMulH_{mz}", (1.05, 3.03, mz), (1.38, 0.048, 0.028), MAT_WALNUT_DARK, bevel=0.003)
# Gothic arch spandrels (angled top corners)
add_box("WinArchL", (0.54, 3.01, 2.68), (0.48, 0.08, 0.07), MAT_WALNUT_TRIM, bevel=0.004)
bpy.data.objects["WinArchL"].rotation_euler = Euler((0, -0.58, 0))
add_box("WinArchR", (1.56, 3.01, 2.68), (0.48, 0.08, 0.07), MAT_WALNUT_TRIM, bevel=0.004)
bpy.data.objects["WinArchR"].rotation_euler = Euler((0, 0.58, 0))

# Curtain Rod & Draped Antique Crushed Velvet Curtains (sculpted pleats + fabric UVs!)
add_cyl("CurtainRod", (1.05, 2.80, 2.98), 0.018, 2.10, MAT_BRASS, rot=(0, math.pi / 2, 0))
add_cyl("CurtainFinialL", (-0.02, 2.80, 2.98), 0.035, 0.05, MAT_BRASS, rot=(0, math.pi / 2, 0))
add_cyl("CurtainFinialR", (2.12, 2.80, 2.98), 0.035, 0.05, MAT_BRASS, rot=(0, math.pi / 2, 0))


def build_curtain(name, x_outer, side):
    """Pleated heavy crushed-velvet drape anchored at outer rod edge with crisp textile UVs."""
    bm = bmesh.new()
    nx, nz = 28, 28
    w_top = 0.42
    z_top, z_bot = 2.96, 0.04
    verts_grid = []
    for iz in range(nz + 1):
        fz = iz / nz
        z = z_top + (z_bot - z_top) * fz
        tie = math.exp(-((fz - 0.62) / 0.16) ** 2)
        width = w_top * (1.0 - 0.15 * tie) * (1.0 + 0.10 * max(0, fz - 0.62))
        row = []
        for ix in range(nx + 1):
            fx = ix / nx
            lx = side * fx * width
            fold = math.sin(fx * math.pi * 7.0 + fz * 0.42) * (0.056 - 0.012 * tie)
            ly = -0.05 - fold - 0.025 * fz
            row.append(bm.verts.new((lx, ly, z)))
        verts_grid.append(row)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for iz in range(nz):
        for ix in range(nx):
            f = bm.faces.new((
                verts_grid[iz][ix],
                verts_grid[iz][ix + 1],
                verts_grid[iz + 1][ix + 1],
                verts_grid[iz + 1][ix],
            ))
            u0, u1 = (ix / nx) * 1.4, ((ix + 1) / nx) * 1.4
            v0, v1 = (iz / nz) * 2.8, ((iz + 1) / nz) * 2.8
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector((x_outer, 2.80, 0.0))
    obj.data.materials.append(MAT_VELVET)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    col_dynamic.objects.link(obj)
    return obj


build_curtain("CurtainLeft", 0.04, 1.0)
build_curtain("CurtainRight", 2.06, -1.0)

# Back-wall brass twin sconce above sideboard
add_cyl("SconceBackPlate", (-0.35, 2.95, 1.85), 0.06, 0.02, MAT_BRASS, rot=(math.pi / 2, 0, 0))
for sx in (-0.47, -0.23):
    add_cyl(f"SconceShade_{sx}", (sx, 2.84, 1.94), 0.048, 0.11, MAT_SHADE)

# ===========================================================================
# 3. RIGHT WALL (X = +3.2) & GRAND CARVED COTSWOLD LIMESTONE FIREPLACE
# ===========================================================================
# Firebox opening at Y = 0.85 (width 0.96 -> Y 0.37..1.33, height 0.86 -> Z 0.08..0.94)
add_box("RightWallFront", (3.25, -1.12, 1.8), (0.16, 2.98, 3.65), MAT_WALNUT, bevel=0.0)
add_box("RightWallRear", (3.25, 2.18, 1.8), (0.16, 1.72, 3.65), MAT_WALNUT, bevel=0.0)
add_box("RightWallOverFire", (3.25, 0.85, 2.28), (0.16, 1.02, 2.68), MAT_WALNUT, bevel=0.0)
# Deep soot-aged brick firebox behind right wall
add_box("FireboxBack", (3.72, 0.85, 0.54), (0.10, 1.06, 0.96), MAT_BRICK, bevel=0.0)
add_box("FireboxSideL", (3.46, 1.36, 0.54), (0.52, 0.08, 0.96), MAT_BRICK, bevel=0.0)
add_box("FireboxSideR", (3.46, 0.34, 0.54), (0.52, 0.08, 0.96), MAT_BRICK, bevel=0.0)
add_box("FireboxTop", (3.46, 0.85, 0.98), (0.54, 1.08, 0.10), MAT_BRICK, bevel=0.0)
add_box("FireboxFloor", (3.44, 0.85, 0.05), (0.62, 1.12, 0.10), MAT_BRICK, bevel=0.0)

# Carved Limestone Surround + Molded Pilasters + Keystone + Hearth Slab + Walnut Mantel Shelf
add_box("HearthSlab", (2.98, 0.85, 0.035), (0.72, 1.92, 0.07), MAT_STONE, bevel=0.01)
add_box("HearthTrim", (2.63, 0.85, 0.045), (0.04, 1.90, 0.055), MAT_BRASS, bevel=0.005)
add_box("FireSurroundL", (3.09, 1.48, 0.72), (0.26, 0.30, 1.34), MAT_STONE, bevel=0.014)
add_box("FireSurroundR", (3.09, 0.22, 0.72), (0.26, 0.30, 1.34), MAT_STONE, bevel=0.014)
# Carved recessed stone pilasters & plinth bases
add_box("FirePlinthL", (3.03, 1.48, 0.14), (0.32, 0.36, 0.16), MAT_STONE, bevel=0.01)
add_box("FirePlinthR", (3.03, 0.22, 0.14), (0.32, 0.36, 0.16), MAT_STONE, bevel=0.01)
add_box("FireLintel", (3.09, 0.85, 1.16), (0.26, 1.56, 0.44), MAT_STONE, bevel=0.014)
add_box("FireKeystone", (2.94, 0.85, 1.16), (0.08, 0.24, 0.30), MAT_STONE, bevel=0.012)
add_box("FireCrestBrass", (2.89, 0.85, 1.16), (0.02, 0.12, 0.14), MAT_BRASS, bevel=0.004)
add_box("CorbelL", (2.93, 1.48, 1.24), (0.16, 0.20, 0.26), MAT_STONE, bevel=0.012)
add_box("CorbelR", (2.93, 0.22, 1.24), (0.16, 0.20, 0.26), MAT_STONE, bevel=0.012)
add_box("MantelShelf", (2.97, 0.85, 1.42), (0.46, 1.96, 0.08), MAT_WALNUT_TRIM, bevel=0.012)
add_box("MantelFrieze", (3.05, 0.85, 1.35), (0.32, 1.80, 0.075), MAT_WALNUT, bevel=0.008)

# Wainscoting & Overmantel Framed Map/Plaque
add_wainscot_panel("Overmantel", 3.17, 0.85, 2.38, 1.50, 1.35, axis="X_POS")
add_wainscot_panel("RightPanelF", 3.17, -0.85, 1.95, 1.15, 1.85, axis="X_POS")
add_wainscot_panel("RightPanelB", 3.17, 2.25, 1.95, 0.86, 1.85, axis="X_POS")
add_box("BaseRightF", (3.16, -1.12, 0.08), (0.04, 2.96, 0.16), MAT_WALNUT_TRIM, bevel=0.006)
add_box("BaseRightB", (3.16, 2.18, 0.08), (0.04, 1.72, 0.16), MAT_WALNUT_TRIM, bevel=0.006)

# Decorative mantel candles (static brass holders + warm cream wax)
for cy in (0.12, 0.26, 1.44, 1.58):
    add_cyl(f"CandleBase_{cy}", (2.96, cy, 1.52), 0.032, 0.13, MAT_BRASS)
    add_cyl(f"CandleWax_{cy}", (2.96, cy, 1.66), 0.015, 0.16, MAT_SHADE)

# ===========================================================================
# 4. LEFT WALL (X = -3.2) — FLOOR-TO-CEILING 3-BAY ARCHITECTURAL BOOKCASE!
# ===========================================================================
# Solid back wall behind bookcase
add_box("LeftWallBack", (-3.26, 0.2, 1.8), (0.12, 5.8, 3.65), MAT_WALNUT_DARK, bevel=0.0)

# Bookcase spans Y = -1.65 to Y = +2.55 (4.20 m total!)
# 3 bays, 4 fluted pilasters at Y = -1.65, -0.25, +1.15, +2.55 (each bay inner width = 1.24 m!)
PILASTERS_Y = [-1.65, -0.25, 1.15, 2.55]
SHELF_Z = [0.74, 1.34, 1.94, 2.54, 3.14]  # top surface of each shelf board (4 usable rows: 0.76..1.32, 1.36..1.92, 1.96..2.52, 2.56..3.12)

# Lower wainscot credenza base under bookcase (Z = 0..0.74, X = -3.20..-2.70)
add_box("BookcaseBase", (-2.96, 0.45, 0.36), (0.48, 4.34, 0.72), MAT_WALNUT, bevel=0.008)
add_box("BookcaseLedge", (-2.93, 0.45, 0.74), (0.56, 4.40, 0.045), MAT_WALNUT_TRIM, bevel=0.008)
# Cabinet doors on lower base
for bi in range(3):
    yc = (PILASTERS_Y[bi] + PILASTERS_Y[bi + 1]) / 2
    for dx in (-0.30, 0.30):
        add_box(f"CabDoor_{bi}_{dx}", (-2.71, yc + dx, 0.36), (0.025, 0.52, 0.52), MAT_WALNUT_DARK, bevel=0.005)
        add_cyl(f"CabKnob_{bi}_{dx}", (-2.69, yc + dx - (0.18 if dx > 0 else -0.18), 0.38), 0.013, 0.022, MAT_BRASS, rot=(0, math.pi / 2, 0))

# Bookcase recessed back panel (X = -3.18)
add_box("BookcaseBacking", (-3.18, 0.45, 2.00), (0.04, 4.30, 2.52), MAT_WALNUT_DARK, bevel=0.0)

# 4 Fluted vertical pilasters & capitals (front at X = -2.80)
for idx, py in enumerate(PILASTERS_Y):
    add_box(f"Pilaster_{idx}", (-2.99, py, 2.00), (0.38, 0.16, 2.52), MAT_WALNUT, bevel=0.008)
    add_box(f"PilasterFace_{idx}", (-2.79, py, 2.00), (0.03, 0.14, 2.40), MAT_WALNUT_TRIM, bevel=0.005)
    add_box(f"PilasterCap_{idx}", (-2.96, py, 3.24), (0.44, 0.22, 0.10), MAT_WALNUT_TRIM, bevel=0.008)
    # Brass library sconce on each pilaster!
    add_cyl(f"ShelfSconceBack_{idx}", (-2.77, py, 2.12), 0.045, 0.02, MAT_BRASS, rot=(0, math.pi / 2, 0))
    add_cyl(f"ShelfSconceArm_{idx}", (-2.71, py, 2.12), 0.01, 0.11, MAT_BRASS, rot=(0, math.pi / 2, 0))
    add_cyl(f"ShelfSconceShade_{idx}", (-2.66, py, 2.20), 0.042, 0.11, MAT_SHADE)

# Shelf boards across all 3 bays (depth X = -3.16 to -2.82, thickness 0.038)
for zi, sz in enumerate(SHELF_Z[1:]):
    add_box(f"ShelfBoard_{zi}", (-2.99, 0.45, sz), (0.34, 4.22, 0.038), MAT_WALNUT_TRIM, bevel=0.005)

# Top Bookcase Cornice
add_box("BookcaseCornice1", (-2.94, 0.45, 3.30), (0.48, 4.42, 0.10), MAT_WALNUT, bevel=0.008)
add_box("BookcaseCornice2", (-2.90, 0.45, 3.39), (0.56, 4.50, 0.09), MAT_WALNUT_TRIM, bevel=0.01)

# Brass Rolling Ladder Rail (running along bookcase face at X = -2.70, Z = 2.66)
add_cyl("LadderRail", (-2.70, 0.45, 2.66), 0.014, 4.30, MAT_BRASS, rot=(math.pi / 2, 0, 0))
for py in PILASTERS_Y:
    add_cyl(f"RailBrack_{py}", (-2.75, py, 2.66), 0.010, 0.10, MAT_BRASS, rot=(0, math.pi / 2, 0))

# ===========================================================================
# 5. EXECUTIVE PARTNERS' DESK (X = 0.0, Y = 0.35, TOP AT Z = 0.78)
# ===========================================================================
# Twin drawer pedestals
add_box("DeskPedL", (-0.64, 0.35, 0.37), (0.48, 0.82, 0.72), MAT_WALNUT, bevel=0.008)
add_box("DeskPedR", (0.64, 0.35, 0.37), (0.48, 0.82, 0.72), MAT_WALNUT, bevel=0.008)
add_box("DeskPlinthL", (-0.64, 0.35, 0.04), (0.52, 0.86, 0.08), MAT_WALNUT_DARK, bevel=0.006)
add_box("DeskPlinthR", (0.64, 0.35, 0.04), (0.52, 0.86, 0.08), MAT_WALNUT_DARK, bevel=0.006)
add_box("DeskModesty", (0.0, 0.64, 0.42), (0.84, 0.04, 0.60), MAT_WALNUT_DARK, bevel=0.005)
add_box("DeskCenterDrawer", (0.0, 0.35, 0.67), (0.84, 0.78, 0.12), MAT_WALNUT, bevel=0.006)
# Molded Desk Top (top surface strictly Z = 0.78!)
add_box("DeskTop", (0.0, 0.35, 0.752), (1.92, 0.94, 0.056), MAT_WALNUT_TRIM, bevel=0.009)
# Green Leather Blotter Inlay (Z = 0.781)
add_box("DeskBlotter", (0.0, 0.35, 0.7805), (1.42, 0.68, 0.004), MAT_LEATHER_GREEN, bevel=0.001)
# Drawer faces & brass handles (facing seated camera -Y)
for px in (-0.64, 0.64):
    for dz in (0.19, 0.39, 0.59):
        add_box(f"Drawer_{px}_{dz}", (px, -0.065, dz), (0.40, 0.022, 0.16), MAT_WALNUT_DARK, bevel=0.004)
        add_box(f"Handle_{px}_{dz}", (px, -0.082, dz), (0.10, 0.018, 0.016), MAT_BRASS, bevel=0.003)
add_box("HandleMid", (0.0, -0.055, 0.67), (0.11, 0.018, 0.016), MAT_BRASS, bevel=0.003)

# ===========================================================================
# 6. FOREGROUND WINGED LEATHER READING ARMCHAIR (behind/around seat so camera feels nestled)
# ===========================================================================
# Placed subtly at Y = -1.95 so seated camera is just above/inside it, and turning left reveals the room cleanly
add_box("ChairSeat", (0.0, -1.95, 0.38), (0.86, 0.74, 0.22), MAT_ARMCHAIR, bevel=0.04)
add_box("ChairArmL", (-0.48, -1.86, 0.62), (0.20, 0.84, 0.34), MAT_ARMCHAIR, bevel=0.06)
add_box("ChairArmR", (0.48, -1.86, 0.62), (0.20, 0.84, 0.34), MAT_ARMCHAIR, bevel=0.06)
add_box("ChairBack", (0.0, -2.30, 0.84), (0.98, 0.20, 0.92), MAT_ARMCHAIR, bevel=0.05)

# ===========================================================================
# 7. LIGHTING SETUP FOR CYCLES GLOBAL ILLUMINATION BAKE
# ===========================================================================
def add_light(name, ltype, loc, energy, color, size=0.4, rot=(0, 0, 0)):
    ld = bpy.data.lights.new(name, type=ltype)
    ld.energy = energy
    ld.color = color
    if ltype == "AREA":
        ld.size = size
    elif ltype == "POINT":
        ld.shadow_soft_size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = Vector(loc)
    lo.rotation_euler = Euler(rot)
    scene.collection.objects.link(lo)
    return lo


# Warm golden chandelier pool
add_light("L_Chandelier", "POINT", (0.0, 0.35, 2.55), 140.0, (1.0, 0.76, 0.44), size=0.35)
# Cracking warm hearth firelight spilling across rug & desk
add_light("L_Firebox", "AREA", (3.05, 0.85, 0.48), 180.0, (1.0, 0.46, 0.14), size=0.65, rot=(0, -math.pi / 2, 0))
# Desk lamp warm pool on blotter
add_light("L_DeskLamp", "POINT", (-0.56, 0.48, 1.12), 55.0, (1.0, 0.80, 0.48), size=0.18)
# Bookcase sconce warm pools (makes the 3 bays glow richly!)
for idx, py in enumerate(PILASTERS_Y):
    add_light(f"L_Shelf_{idx}", "POINT", (-2.42, py, 2.15), 42.0, (1.0, 0.72, 0.38), size=0.22)
# Soft cool moonlight entering from Gothic window
add_light("L_Moonlight", "AREA", (1.05, 3.25, 1.85), 90.0, (0.45, 0.62, 0.95), size=1.4, rot=(-math.pi / 2, 0, 0))
# Gentle warm fill behind camera so chair/foreground never crush to pure black
add_light("L_BackFill", "POINT", (0.0, -1.6, 2.1), 45.0, (0.95, 0.72, 0.46), size=0.8)

# ===========================================================================
# 8. PRE-BAKE CHECK RENDERS (FAST VERIFICATION)
# ===========================================================================
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 24.0
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 90


def aim_camera(pos, target, lens=24.0):
    cam.location = Vector(pos)
    direction = Vector(target) - Vector(pos)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = lens


# ===========================================================================
# 9. APPLY CLEAN WORLD-SPACE BOX UVS & EXPORT CRISP MULTI-MATERIAL PBR GLB
# ===========================================================================
def apply_world_box_uvs(obj, uv_scale=0.52):
    """Assign crisp world-space triplanar UVs to every face so repeating walnut grain never blurs or stretches."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    mat_w = obj.matrix_world
    for face in bm.faces:
        n = (mat_w.to_3x3() @ face.normal).normalized()
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            p = mat_w @ loop.vert.co
            if az >= ax and az >= ay:
                u, v = p.x * uv_scale, p.y * uv_scale
            elif ax >= ay and ax >= az:
                u, v = p.y * uv_scale, p.z * uv_scale
            else:
                u, v = p.x * uv_scale, p.z * uv_scale
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(me)
    bm.free()


static_objs = [o for o in col_static.objects if o.type == "MESH"]
for o in static_objs:
    apply_world_box_uvs(o, uv_scale=0.52)

bpy.ops.object.select_all(action="DESELECT")
for o in static_objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = static_objs[0]
bpy.ops.object.join()
room_shell = bpy.context.view_layer.objects.active
room_shell.name = "NookArchitecturePBR"

# ===========================================================================
# 10. EXPORT CLEAN GLB (Crisp Multi-Material PBR Room + Persian Rug + Chandelier)
# ===========================================================================
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
room_shell.select_set(True)
for o in col_dynamic.objects:
    o.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    use_selection=True,
    export_image_format="JPEG",
    export_jpeg_quality=90,
    export_yup=True,
    export_apply=True,
)

manifest = {
    "deskTopY": 0.782,
    "deskCenter": [0.0, 0.782, -0.35],
    "sideboardTop": [-0.35, 0.842, -2.68],
    "fireboxCenter": [3.32, 0.44, -0.85],
    "windowOpening": {"center": [1.05, 1.75, -3.02], "width": 1.36, "height": 2.16},
    "ladderRail": {"x": -2.70, "y": 2.66, "zMin": -2.45, "zMax": 1.55},
    "bookcase": {
        "frontX": -2.83,
        "backX": -3.15,
        "depth": 0.30,
        "bays": [
            {"id": "bay-left", "zMin": -2.46, "zMax": -1.24},
            {"id": "bay-center", "zMin": -1.06, "zMax": 0.16},
            {"id": "bay-right", "zMin": 0.34, "zMax": 1.56},
        ],
        "shelvesY": [0.764, 1.360, 1.960, 2.560],
        "rowHeight": 0.555,
    },
    "cameras": {
        "seated": {"pos": [0.0, 1.38, 2.18], "target": [0.0, 1.22, -1.80], "fov": 56},
        "bookshelf": {"pos": [0.35, 1.78, -0.45], "target": [-2.95, 1.78, -0.45], "fov": 50},
        "desk": {"pos": [0.0, 1.34, 0.92], "target": [0.0, 0.84, -0.35], "fov": 44},
        "window": {"pos": [0.85, 1.62, -0.45], "target": [1.05, 1.68, -3.05], "fov": 46},
        "mantel": {"pos": [0.75, 1.26, -0.85], "target": [3.15, 1.05, -0.85], "fov": 48},
        "gramophone": {"pos": [-0.30, 1.32, -1.05], "target": [-0.35, 1.12, -2.68], "fov": 42},
    },
}
os.makedirs(os.path.dirname(OUT_MANIFEST), exist_ok=True)
with open(OUT_MANIFEST, "w") as fp:
    json.dump(manifest, fp, indent=2)

print(f"DONE! Exported {OUT_GLB} ({os.path.getsize(OUT_GLB)//1024} KB)")
