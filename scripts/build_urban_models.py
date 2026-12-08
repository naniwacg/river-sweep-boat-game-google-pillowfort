import math
import os
import bpy
import bmesh

OUT_DIR = "/workspace/assets/models"
TEX_DIR = "/workspace/assets/textures"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_textured_mat(name, image_path, roughness=0.78, metallic=0.0, tint=None, tint_factor=0.25):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(image_path, check_existing=True)

    if tint is not None:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = tint_factor
        mix.inputs[7].default_value = (*tint, 1.0)
        nt.links.new(tex.outputs["Color"], mix.inputs[6])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    else:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def set_flat_shading(obj):
    if obj.type == "MESH":
        for poly in obj.data.polygons:
            poly.use_smooth = False


def assign_mat(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def add_box_uv(obj, scale=0.35):
    if obj.type != "MESH":
        return
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            if az >= ax and az >= ay:
                u, w = v.x * scale, v.y * scale
            elif ax >= ay:
                u, w = v.y * scale, v.z * scale
            else:
                u, w = v.x * scale, v.z * scale
            uv_layer[loop_idx].uv = (u, w)


def add_box(loc, scale, mat, rot=(0, 0, 0), uv_scale=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.scale = scale
    assign_mat(obj, mat)
    set_flat_shading(obj)
    if uv_scale > 0:
        add_box_uv(obj, uv_scale)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_lights=False,
        export_cameras=False,
        export_apply=True,
    )
    print(f"Exported {path}")


# ---------------------------------------------------------
# 1. Red-Brick Elevated Arch Viaduct Bay (赤レンガ高架橋)
#    Front faces -X (toward river on right bank; rotated PI on left bank)
#    Span along Y: 8.55m (tiles cleanly at 8.25m pitch along curved river)
# ---------------------------------------------------------
def build_brick_viaduct_bay():
    clear_scene()
    brick_tex = os.path.join(TEX_DIR, "red_brick.png")
    if os.path.exists(brick_tex):
        m_brick = make_textured_mat(
            "ViaductBrick", brick_tex, roughness=0.80, tint=(0.88, 0.42, 0.30), tint_factor=0.35
        )
    else:
        m_brick = make_mat("ViaductBrick", (0.64, 0.25, 0.18), roughness=0.82)

    m_stone = make_mat("ViaductStone", (0.86, 0.84, 0.78), roughness=0.78)
    m_cornice = make_mat("ViaductCornice", (0.76, 0.77, 0.76), roughness=0.80)
    m_dark_steel = make_mat("ViaductSteel", (0.18, 0.21, 0.24), roughness=0.45, metallic=0.55)
    m_glass = make_mat("ViaductGlass", (0.10, 0.18, 0.24), roughness=0.14, metallic=0.30)
    m_interior = make_mat(
        "ViaductInterior", (0.20, 0.24, 0.26), roughness=0.85,
        emission=(0.95, 0.82, 0.60), emission_strength=0.18,
    )
    m_leaf1 = make_mat("ViaductLeaf1", (0.18, 0.48, 0.22), roughness=0.72)
    m_leaf2 = make_mat("ViaductLeaf2", (0.28, 0.62, 0.28), roughness=0.68)
    m_rail_wood = make_mat("ViaductTopBar", (0.72, 0.60, 0.40), roughness=0.68)

    half_y = 4.28  # 8.56m total length for tight curve overlap
    front_x = -2.60
    recess_x = -1.35
    back_x = 3.10
    arch_r = 2.72
    spring_z = 1.55
    top_z = 5.45

    # Solid rear viaduct structure behind the recessed arch glass
    add_box((0.95, 0, top_z * 0.5), (4.30, half_y * 2.0, top_z), m_brick, uv_scale=0.35)

    # Left and right lower brick piers (below arch springline)
    pier_w = half_y - arch_r  # ~1.56m each side
    for sy in (-1, 1):
        py = sy * (arch_r + pier_w * 0.5)
        add_box((front_x + 0.68, py, spring_z * 0.5), (1.36, pier_w, spring_z), m_brick, uv_scale=0.35)
        # Cream limestone horizontal decorative pier bands (like reference photo)
        for bz in (0.36, 0.88, 1.38):
            add_box((front_x + 0.02, py, bz), (0.18, pier_w * 0.62, 0.24), m_stone)

    # Sculpted curved semi-circular arch spandrel front wall (extruded from front_x to recess_x)
    bm = bmesh.new()
    segs = 12
    # Build arch curve points from y = -arch_r (angle PI) to y = +arch_r (angle 0)
    arch_pts = []
    for i in range(segs + 1):
        ang = math.pi * (1.0 - i / segs)
        ay = math.cos(ang) * arch_r
        az = spring_z + math.sin(ang) * arch_r
        arch_pts.append((ay, az))

    # For each segment, create a quad on the front face, a quad on the recess face, and the underside soffit
    for i in range(segs):
        y0, z0 = arch_pts[i]
        y1, z1 = arch_pts[i + 1]
        # Top edge maps linearly across [-half_y, +half_y] or directly above y0..y1
        ty0 = -half_y if i == 0 else y0
        ty1 = half_y if i == segs - 1 else y1

        # Front face quad (facing -X)
        vf0 = bm.verts.new((front_x, y0, z0))
        vf1 = bm.verts.new((front_x, y1, z1))
        vf2 = bm.verts.new((front_x, ty1, top_z))
        vf3 = bm.verts.new((front_x, ty0, top_z))
        bm.faces.new((vf0, vf3, vf2, vf1))

        # Underside arch soffit (curving inward from front_x to recess_x)
        vr0 = bm.verts.new((recess_x, y0, z0))
        vr1 = bm.verts.new((recess_x, y1, z1))
        bm.faces.new((vf0, vf1, vr1, vr0))

        # Top deck strip
        vt2 = bm.verts.new((recess_x, ty1, top_z))
        vt3 = bm.verts.new((recess_x, ty0, top_z))
        bm.faces.new((vf3, vt3, vt2, vf2))

    # Fill the two triangular spandrel corners between y = ±half_y and y = ±arch_r from spring_z to top_z
    for sy in (-1, 1):
        ya = sy * arch_r
        yb = sy * half_y
        v0 = bm.verts.new((front_x, ya, spring_z))
        v1 = bm.verts.new((front_x, yb, spring_z))
        v2 = bm.verts.new((front_x, yb, top_z))
        if sy == -1:
            bm.faces.new((v0, v2, v1))
        else:
            bm.faces.new((v0, v1, v2))

    mesh = bpy.data.meshes.new("BrickArchSpandrel")
    bm.to_mesh(mesh)
    bm.free()
    spandrel_obj = bpy.data.objects.new("BrickArchSpandrel", mesh)
    bpy.context.collection.objects.link(spandrel_obj)
    assign_mat(spandrel_obj, m_brick)
    set_flat_shading(spandrel_obj)
    add_box_uv(spandrel_obj, 0.35)

    # Single cream stone circular medallion at bay joint so adjacent bays show one medallion between arches
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=12, radius=0.40, depth=0.14,
        location=(front_x - 0.04, 4.12, 4.18),
        rotation=(0, math.radians(90), 0),
    )
    med = bpy.context.active_object
    assign_mat(med, m_stone)
    set_flat_shading(med)

    # Recessed dark glass storefront facade inside the arch opening
    add_box((recess_x + 0.06, 0, 2.20), (0.14, arch_r * 2.02, 4.30), m_glass)
    add_box((recess_x + 0.24, 0, 1.55), (0.12, arch_r * 1.85, 2.80), m_interior)
    # Dark steel vertical & horizontal window mullions inside arch
    for my in (-1.65, -0.55, 0.55, 1.65):
        add_box((recess_x - 0.02, my, 2.10), (0.12, 0.10, 4.15), m_dark_steel)
    for mz in (0.15, 1.48, 2.72):
        add_box((recess_x - 0.02, 0, mz), (0.12, arch_r * 1.96, 0.10), m_dark_steel)

    # Upper concrete cornice band & top deck slab
    add_box((0.15, 0, top_z + 0.22), (5.95, half_y * 2.0, 0.44), m_cornice)

    # Elevated viaduct safety railing / low wall along the top edge
    add_box((front_x + 0.08, 0, top_z + 0.92), (0.14, half_y * 2.0, 0.12), m_rail_wood)
    add_box((front_x + 0.08, 0, top_z + 0.62), (0.10, half_y * 2.0, 0.08), m_dark_steel)
    for py in (-3.2, -1.6, 0.0, 1.6, 3.2):
        add_box((front_x + 0.08, py, top_z + 0.72), (0.10, 0.10, 0.65), m_dark_steel)

    # Lower riverside metal railing in front of the arch walkway
    rail_x = front_x - 0.92
    add_box((rail_x, 0, 0.96), (0.09, half_y * 2.0, 0.09), m_dark_steel)
    add_box((rail_x, 0, 0.52), (0.07, half_y * 2.0, 0.07), m_dark_steel)
    for py in (-3.6, -1.8, 0.0, 1.8, 3.6):
        add_box((rail_x, py, 0.48), (0.08, 0.08, 0.98), m_dark_steel)

    # Lush overhanging ivy & top greenery bushes along the viaduct cornice
    vine_clusters = [
        ((front_x - 0.12, -3.1, top_z - 0.15), (0.38, 1.15, 0.62), m_leaf1),
        ((front_x - 0.16, -2.2, top_z - 0.35), (0.32, 0.75, 0.75), m_leaf2),
        ((front_x - 0.12, 1.8, top_z - 0.12), (0.36, 1.05, 0.55), m_leaf1),
        ((front_x - 0.14, 2.8, top_z - 0.28), (0.30, 0.80, 0.65), m_leaf2),
    ]
    for loc, sc, mat in vine_clusters:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.65, location=loc)
        v = bpy.context.active_object
        v.scale = sc
        assign_mat(v, mat)
        set_flat_shading(v)

    top_shrubs = [
        ((front_x + 0.75, -2.4, top_z + 1.15), 1.05, m_leaf1),
        ((front_x + 0.85, -1.4, top_z + 1.45), 0.92, m_leaf2),
        ((front_x + 0.80, 1.5, top_z + 1.25), 1.12, m_leaf2),
        ((front_x + 0.95, 2.7, top_z + 1.05), 0.85, m_leaf1),
    ]
    for loc, rad, mat in top_shrubs:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rad, location=loc)
        sh = bpy.context.active_object
        sh.scale = (0.9, 1.15, 0.85)
        assign_mat(sh, mat)
        set_flat_shading(sh)

    export_glb("brick_viaduct_bay.glb")


# ---------------------------------------------------------
# 2. Modern Glass Curtain-Wall Skyscraper (ガラス張り高層ビル)
#    Inspired by the tall blue-green glass towers with terracotta core accent
# ---------------------------------------------------------
def build_skyscraper_glass():
    clear_scene()
    m_glass = make_mat("SkyGlass", (0.34, 0.58, 0.68), roughness=0.16, metallic=0.35)
    m_glass_dark = make_mat("SkyGlassDark", (0.20, 0.38, 0.48), roughness=0.18, metallic=0.32)
    m_mullion = make_mat("SkyMullion", (0.78, 0.83, 0.86), roughness=0.42, metallic=0.45)
    m_terracotta = make_mat("SkyCoreAccent", (0.76, 0.40, 0.28), roughness=0.62)
    m_roof = make_mat("SkyRoof", (0.48, 0.53, 0.58), roughness=0.78)

    w_x = 11.5
    w_y = 14.2
    h_z = 38.0

    # Main glass tower volume
    add_box((0, 0, h_z * 0.5), (w_x, w_y, h_z), m_glass)

    # Terracotta accent elevator core strip along one side (just like the reference photo!)
    add_box((-w_x * 0.5 + 0.2, -w_y * 0.5 + 1.15, h_z * 0.5), (0.8, 2.3, h_z + 0.2), m_terracotta)
    for fz in range(3, int(h_z), 3):
        add_box((-w_x * 0.5 - 0.16, -w_y * 0.5 + 1.15, fz), (0.18, 1.35, 1.45), m_glass_dark)

    # Crisp horizontal spandrel bands around all 4 sides
    for fz in range(2, int(h_z) + 1, 3):
        add_box((0, 0, fz), (w_x + 0.26, w_y + 0.26, 0.34), m_mullion)

    # Vertical structural mullions on river-facing (-X) and side (±Y) facades
    for my in (-4.8, -2.4, 0.0, 2.4, 4.8):
        add_box((-w_x * 0.5 - 0.08, my, h_z * 0.5), (0.20, 0.22, h_z), m_mullion)
        add_box((w_x * 0.5 + 0.08, my, h_z * 0.5), (0.20, 0.22, h_z), m_mullion)
    for mx in (-3.6, 0.0, 3.6):
        add_box((mx, -w_y * 0.5 - 0.08, h_z * 0.5), (0.22, 0.20, h_z), m_mullion)
        add_box((mx, w_y * 0.5 + 0.08, h_z * 0.5), (0.22, 0.20, h_z), m_mullion)

    # Rooftop parapet & mechanical crown
    add_box((0, 0, h_z + 0.6), (w_x + 0.3, w_y + 0.3, 1.2), m_mullion)
    add_box((0.5, 0.5, h_z + 2.4), (w_x * 0.65, w_y * 0.62, 2.8), m_roof)

    export_glb("skyscraper_glass.glb")


# ---------------------------------------------------------
# 3. Sleek Concrete & Glass Office Tower (オフィス高層ビル)
#    Inspired by the center-right light-grey stepped urban skyscrapers
# ---------------------------------------------------------
def build_skyscraper_office():
    clear_scene()
    m_conc = make_mat("OffConc", (0.82, 0.85, 0.88), roughness=0.72)
    m_conc_hi = make_mat("OffConcHi", (0.90, 0.92, 0.94), roughness=0.68)
    m_win = make_mat("OffWin", (0.24, 0.44, 0.56), roughness=0.18, metallic=0.28)
    m_dark = make_mat("OffDark", (0.34, 0.40, 0.46), roughness=0.58)

    w_x = 10.5
    w_y = 12.0
    h_main = 31.0

    # Main concrete core
    add_box((0, 0, h_main * 0.5), (w_x, w_y, h_main), m_conc)

    # Horizontal ribbon glass windows wrapping each floor
    for fz in range(3, int(h_main) - 1, 2):
        if fz % 2 == 1:
            add_box((0, 0, fz), (w_x + 0.14, w_y + 0.14, 1.15), m_win)

    # Corner vertical concrete pilasters framing the glass ribbons
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(
                (sx * (w_x * 0.5 - 0.55), sy * (w_y * 0.5 - 0.55), h_main * 0.5),
                (1.35, 1.35, h_main + 0.2),
                m_conc_hi,
            )
    # Center vertical fin on front facade
    add_box((-w_x * 0.5 - 0.06, 0, h_main * 0.5), (0.36, 1.10, h_main + 0.2), m_conc_hi)

    # Stepped upper crown with louvered fins
    add_box((0, 0, h_main + 2.6), (w_x * 0.78, w_y * 0.80, 5.2), m_conc_hi)
    add_box((0, 0, h_main + 2.6), (w_x * 0.80, w_y * 0.64, 3.4), m_win)
    add_box((0, 0, h_main + 5.6), (w_x * 0.55, w_y * 0.55, 1.2), m_dark)
    # Slim antenna spire
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.12, depth=4.5, location=(0, 0, h_main + 8.4))
    assign_mat(bpy.context.active_object, m_dark)
    set_flat_shading(bpy.context.active_object)

    export_glb("skyscraper_office.glb")


# ---------------------------------------------------------
# 4. Urban Mid-Rise Concrete Office Block (都会の中層ビル)
#    Inspired by the clean white/grey office block with grid square windows
# ---------------------------------------------------------
def build_urban_midrise():
    clear_scene()
    m_wall = make_mat("MidWall", (0.88, 0.90, 0.91), roughness=0.74)
    m_base = make_mat("MidBase", (0.58, 0.62, 0.65), roughness=0.78)
    m_win = make_mat("MidWin", (0.20, 0.34, 0.44), roughness=0.20, metallic=0.24)
    m_roof = make_mat("MidRoof", (0.66, 0.70, 0.73), roughness=0.80)

    w_x = 9.0
    w_y = 12.6
    h_z = 17.5

    add_box((0, 0, 1.4), (w_x + 0.2, w_y + 0.2, 2.8), m_base)
    add_box((0, 0, h_z * 0.5 + 1.0), (w_x, w_y, h_z - 2.0), m_wall)

    # Neat grid of square office windows on front (-X) and sides (±Y)
    for fz in (4.6, 7.6, 10.6, 13.6, 16.2):
        for wy in (-4.4, -2.2, 0.0, 2.2, 4.4):
            add_box((-w_x * 0.5 - 0.06, wy, fz), (0.16, 1.35, 1.45), m_win)
        for wx in (-2.4, 0.0, 2.4):
            add_box((wx, -w_y * 0.5 - 0.06, fz), (1.35, 0.16, 1.45), m_win)
            add_box((wx, w_y * 0.5 + 0.06, fz), (1.35, 0.16, 1.45), m_win)

    # Rooftop parapet & AC units
    add_box((0, 0, h_z + 0.35), (w_x + 0.24, w_y + 0.24, 0.7), m_roof)
    add_box((1.2, -2.2, h_z + 1.2), (2.4, 3.0, 1.4), m_base)
    add_box((-1.0, 2.8, h_z + 1.0), (2.0, 2.2, 1.0), m_base)

    export_glb("urban_midrise.glb")


# ---------------------------------------------------------
# 5. Obstacle: Urban Moored Maintenance Barge (係留作業船)
# ---------------------------------------------------------
def build_moored_barge():
    clear_scene()
    m_hull = make_mat("BargeHull", (0.20, 0.25, 0.30), roughness=0.62, metallic=0.28)
    m_deck = make_mat("BargeDeck", (0.48, 0.52, 0.55), roughness=0.78)
    m_orange = make_mat("BargeOrange", (0.95, 0.38, 0.12), roughness=0.40)
    m_yellow = make_mat("BargeYellow", (1.0, 0.80, 0.12), roughness=0.35)
    m_cabin = make_mat("BargeCabin", (0.94, 0.95, 0.96), roughness=0.55)
    m_win = make_mat("BargeWin", (0.18, 0.42, 0.56), roughness=0.18, metallic=0.22)
    m_beacon = make_mat(
        "BargeBeacon", (1.0, 0.76, 0.14), roughness=0.18,
        emission=(1.0, 0.72, 0.10), emission_strength=1.9,
    )

    # Sturdy flat pontoon barge hull (elongated along Y = river flow)
    add_box((0, 0, 0.24), (2.95, 4.90, 0.78), m_hull)
    # Raised deck plate
    add_box((0, 0, 0.68), (2.65, 4.55, 0.16), m_deck)
    # High-visibility orange gunwale coaming & yellow rubber fenders along sides
    add_box((0, 0, 0.86), (2.82, 4.72, 0.22), m_orange)
    for sy in (-1.5, 0.0, 1.5):
        add_box((-1.54, sy, 0.42), (0.18, 0.65, 0.32), m_yellow)
        add_box((1.54, sy, 0.42), (0.18, 0.65, 0.32), m_yellow)
    # Bold front & rear hazard bumper bars
    add_box((0, -2.50, 0.52), (2.55, 0.22, 0.34), m_yellow)
    add_box((0, 2.50, 0.52), (2.55, 0.22, 0.34), m_yellow)

    # Compact aft equipment / wheelhouse cabin
    add_box((0, 0.85, 1.62), (1.95, 1.85, 1.38), m_cabin)
    add_box((0, 0.85, 2.38), (2.15, 2.05, 0.16), m_orange)
    # Cabin windows
    add_box((0, -0.10, 1.82), (1.52, 0.10, 0.58), m_win)
    add_box((-1.00, 0.85, 1.82), (0.10, 1.25, 0.54), m_win)
    add_box((1.00, 0.85, 1.82), (0.10, 1.25, 0.54), m_win)

    # Forward deck safety cones & equipment crate
    add_box((-0.55, -1.05, 1.08), (0.85, 0.85, 0.62), m_yellow)
    for cx, cy in ((0.65, -1.25), (0.65, -0.45)):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.22, radius2=0.06, depth=0.55, location=(cx, cy, 1.04))
        assign_mat(bpy.context.active_object, m_orange)
        set_flat_shading(bpy.context.active_object)

    # Tall warning mast + glowing amber beacon on cabin roof
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.07, depth=1.15, location=(0, 0.85, 2.98))
    assign_mat(bpy.context.active_object, m_hull)
    set_flat_shading(bpy.context.active_object)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.26, location=(0, 0.85, 3.66))
    assign_mat(bpy.context.active_object, m_beacon)
    set_flat_shading(bpy.context.active_object)

    export_glb("moored_barge.glb")


if __name__ == "__main__":
    build_brick_viaduct_bay()
    build_skyscraper_glass()
    build_skyscraper_office()
    build_urban_midrise()
    build_moored_barge()
    print("All urban Stage 3 models built successfully.")
