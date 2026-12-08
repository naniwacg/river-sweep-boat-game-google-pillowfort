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


def make_textured_mat(name, image_path, roughness=0.78, metallic=0.0, tint=None):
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
        mix.inputs["Factor"].default_value = 0.25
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


def add_box_uv(obj, scale=0.4):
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


def add_prism_roof(name, width_x, depth_y, height_z, base_z, mat):
    """Creates a clean gable (triangular prism) roof along the Y axis."""
    bm = bmesh.new()
    hw = width_x * 0.5
    hd = depth_y * 0.5
    v0 = bm.verts.new((-hw, -hd, base_z))
    v1 = bm.verts.new((hw, -hd, base_z))
    v2 = bm.verts.new((0, -hd, base_z + height_z))
    v3 = bm.verts.new((-hw, hd, base_z))
    v4 = bm.verts.new((hw, hd, base_z))
    v5 = bm.verts.new((0, hd, base_z + height_z))

    bm.faces.new((v0, v1, v2))
    bm.faces.new((v5, v4, v3))
    bm.faces.new((v0, v3, v4, v1))
    bm.faces.new((v0, v2, v5, v3))
    bm.faces.new((v1, v4, v5, v2))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    assign_mat(obj, mat)
    set_flat_shading(obj)
    return obj


def add_hip_roof(name, width_x, depth_y, ridge_y, height_z, base_z, mat):
    """Creates a clean Japanese hipped roof (寄棟屋根)."""
    bm = bmesh.new()
    hw = width_x * 0.5
    hd = depth_y * 0.5
    hr = ridge_y * 0.5
    v0 = bm.verts.new((-hw, -hd, base_z))
    v1 = bm.verts.new((hw, -hd, base_z))
    v2 = bm.verts.new((hw, hd, base_z))
    v3 = bm.verts.new((-hw, hd, base_z))
    r0 = bm.verts.new((0, -hr, base_z + height_z))
    r1 = bm.verts.new((0, hr, base_z + height_z))

    bm.faces.new((v0, v3, v2, v1))
    bm.faces.new((v0, v1, r0))
    bm.faces.new((v2, v3, r1))
    bm.faces.new((v1, v2, r1, r0))
    bm.faces.new((v3, v0, r0, r1))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    assign_mat(obj, mat)
    set_flat_shading(obj)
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
# 1. Residential House A: Classic Terracotta Gable Roof House
#    Front faces -X (toward the river when placed on right bank)
# ---------------------------------------------------------
def build_house_a():
    clear_scene()
    m_wall = make_mat("HouseAWall", (0.97, 0.94, 0.86), roughness=0.72)
    m_base = make_mat("HouseABase", (0.68, 0.70, 0.72), roughness=0.85)
    m_roof = make_mat("HouseARoof", (0.84, 0.34, 0.24), roughness=0.55)
    m_trim = make_mat("HouseATrim", (0.96, 0.96, 0.96), roughness=0.5)
    m_win = make_mat("HouseAWin", (0.28, 0.56, 0.76), roughness=0.18, metallic=0.15)
    m_door = make_mat("HouseADoor", (0.52, 0.30, 0.16), roughness=0.6)
    m_balc = make_mat("HouseABalc", (0.88, 0.84, 0.76), roughness=0.7)

    # Foundation plinth
    add_box((0, 0, 0.25), (5.2, 6.2, 0.50), m_base)
    # Main 2-story body
    add_box((0, 0, 2.55), (4.8, 5.8, 4.10), m_wall)
    # Gable roof with overhang
    add_prism_roof("HouseARoofMesh", 5.8, 6.6, 2.1, 4.55, m_roof)

    # Front (-X) windows & door
    add_box((-2.44, -1.1, 1.50), (0.12, 1.10, 1.95), m_door)
    add_box((-2.55, -1.1, 2.62), (0.55, 1.45, 0.14), m_roof)  # entrance awning
    add_box((-2.44, 1.15, 1.75), (0.12, 1.55, 1.15), m_win)
    add_box((-2.42, 1.15, 1.75), (0.08, 1.72, 1.32), m_trim)

    # 2nd floor front windows + balcony
    for wy in (-1.3, 1.3):
        add_box((-2.44, wy, 3.60), (0.12, 1.30, 1.05), m_win)
        add_box((-2.42, wy, 3.60), (0.08, 1.46, 1.22), m_trim)
    add_box((-2.72, 0.0, 2.88), (0.68, 4.2, 0.16), m_balc)
    add_box((-3.02, 0.0, 3.30), (0.10, 4.2, 0.76), m_trim)

    # Side windows (+Y and -Y)
    for sy in (-2.94, 2.94):
        for wz in (1.75, 3.55):
            add_box((0.0, sy, wz), (1.45, 0.12, 1.05), m_win)
            add_box((0.0, sy * 0.995, wz), (1.62, 0.08, 1.20), m_trim)

    export_glb("house_a.glb")


# ---------------------------------------------------------
# 2. Residential House B: Slate-Blue Hip Roof House
# ---------------------------------------------------------
def build_house_b():
    clear_scene()
    m_wall = make_mat("HouseBWall", (0.94, 0.96, 0.98), roughness=0.70)
    m_accent = make_mat("HouseBAccent", (0.82, 0.88, 0.92), roughness=0.72)
    m_base = make_mat("HouseBBase", (0.64, 0.67, 0.70), roughness=0.85)
    m_roof = make_mat("HouseBRoof", (0.24, 0.42, 0.62), roughness=0.52)
    m_trim = make_mat("HouseBTrim", (0.98, 0.98, 0.98), roughness=0.45)
    m_win = make_mat("HouseBWin", (0.26, 0.54, 0.74), roughness=0.18, metallic=0.15)
    m_door = make_mat("HouseBDoor", (0.20, 0.48, 0.44), roughness=0.55)

    add_box((0, 0, 0.25), (5.6, 5.4, 0.50), m_base)
    add_box((0, 0, 1.55), (5.2, 5.0, 2.15), m_accent)
    add_box((0.15, 0, 3.55), (4.8, 4.8, 1.95), m_wall)
    # 1st floor eaves overhang
    add_box((-2.52, 0, 2.65), (0.65, 5.2, 0.16), m_roof)
    # Hip roof
    add_hip_roof("HouseBRoofMesh", 5.7, 5.8, 2.2, 1.85, 4.50, m_roof)
    # Small chimney
    add_box((1.1, 1.2, 5.65), (0.65, 0.65, 1.15), m_base)

    # Front windows & door
    add_box((-2.63, 1.15, 1.48), (0.12, 1.05, 1.90), m_door)
    add_box((-2.63, -0.95, 1.72), (0.12, 1.75, 1.15), m_win)
    add_box((-2.61, -0.95, 1.72), (0.08, 1.92, 1.32), m_trim)

    for wy in (-1.05, 1.05):
        add_box((-2.28, wy, 3.60), (0.12, 1.30, 1.05), m_win)
        add_box((-2.26, wy, 3.60), (0.08, 1.45, 1.20), m_trim)

    # Side windows
    for sy in (-2.54, 2.54):
        add_box((0.0, sy, 1.72), (1.50, 0.12, 1.05), m_win)
        add_box((0.15, sy * 0.96, 3.60), (1.40, 0.12, 1.00), m_win)

    export_glb("house_b.glb")


# ---------------------------------------------------------
# 3. Residential House C: Modern Warm-Wood & Sage Shed Roof House
# ---------------------------------------------------------
def build_house_c():
    clear_scene()
    m_wall = make_mat("HouseCWall", (0.98, 0.95, 0.89), roughness=0.72)
    m_wood = make_mat("HouseCWood", (0.76, 0.54, 0.34), roughness=0.75)
    m_base = make_mat("HouseCBase", (0.62, 0.64, 0.66), roughness=0.85)
    m_roof = make_mat("HouseCRoof", (0.24, 0.54, 0.44), roughness=0.52)
    m_trim = make_mat("HouseCTrim", (0.28, 0.32, 0.36), roughness=0.5)
    m_win = make_mat("HouseCWin", (0.30, 0.62, 0.78), roughness=0.16, metallic=0.18)

    add_box((0, 0, 0.25), (5.0, 5.6, 0.50), m_base)
    add_box((0, 0, 2.55), (4.6, 5.2, 4.10), m_wall)
    # Wood-slat accent panel on left side of front facade
    add_box((-2.34, -1.25, 2.55), (0.12, 2.10, 3.95), m_wood)

    # Slanted modern shed roof (片流れ屋根)
    add_box((0, 0, 4.95), (5.4, 5.9, 0.24), m_roof, rot=(0, math.radians(-11), 0))
    # Roof side wedge fill
    add_box((0, 0, 4.72), (4.55, 5.15, 0.35), m_wall)

    # Large modern windows
    add_box((-2.35, 1.05, 1.70), (0.12, 1.85, 1.45), m_win)
    add_box((-2.33, 1.05, 1.70), (0.08, 2.02, 1.62), m_trim)
    add_box((-2.35, 0.65, 3.65), (0.12, 2.40, 1.10), m_win)
    add_box((-2.33, 0.65, 3.65), (0.08, 2.56, 1.26), m_trim)
    # Balcony rail
    add_box((-2.62, 0.65, 2.95), (0.56, 2.75, 0.14), m_base)
    add_box((-2.88, 0.65, 3.35), (0.08, 2.75, 0.72), m_wood)

    for sy in (-2.64, 2.64):
        add_box((0.0, sy, 3.60), (1.60, 0.12, 1.00), m_win)

    export_glb("house_c.glb")


# ---------------------------------------------------------
# 4. Small Japanese Residential Apartment (3-Story 低層マンション)
# ---------------------------------------------------------
def build_apartment():
    clear_scene()
    m_wall = make_mat("AptWall", (0.95, 0.92, 0.85), roughness=0.74)
    m_band = make_mat("AptBand", (0.86, 0.56, 0.38), roughness=0.68)
    m_roof = make_mat("AptRoof", (0.58, 0.62, 0.66), roughness=0.82)
    m_base = make_mat("AptBase", (0.60, 0.63, 0.66), roughness=0.86)
    m_win = make_mat("AptWin", (0.26, 0.54, 0.74), roughness=0.18, metallic=0.15)
    m_rail = make_mat("AptRail", (0.94, 0.95, 0.96), roughness=0.45)

    # 3-story main block
    add_box((0, 0, 0.30), (6.0, 9.6, 0.60), m_base)
    add_box((0, 0, 4.35), (5.6, 9.2, 7.50), m_wall)
    # Decorative terracotta architectural horizontal bands
    for bz in (2.85, 5.35, 7.95):
        add_box((0, 0, bz), (5.78, 9.38, 0.28), m_band)

    # Flat rooftop parapet & utility penthouse
    add_box((0, 0, 8.22), (5.8, 9.4, 0.24), m_roof)
    add_box((0.8, -1.8, 9.0), (2.2, 2.6, 1.45), m_wall)
    add_box((0.8, -1.8, 9.78), (2.4, 2.8, 0.16), m_roof)

    # 3 floors x 3 units facing river (-X) with balconies & sliding glass doors
    for floor in range(3):
        fz = 1.65 + floor * 2.50
        # Continuous balcony slab
        add_box((-3.15, 0, fz - 0.95), (0.85, 8.8, 0.16), m_base)
        add_box((-3.52, 0, fz - 0.50), (0.10, 8.8, 0.80), m_rail)
        # Unit divider partitions & windows
        for uy in (-2.8, 0.0, 2.8):
            add_box((-2.83, uy, fz), (0.10, 2.0, 1.55), m_win)
        for dy in (-1.4, 1.4):
            add_box((-3.15, dy, fz - 0.15), (0.75, 0.10, 1.55), m_wall)

    # Side windows
    for sy in (-4.64, 4.64):
        for floor in range(3):
            fz = 1.75 + floor * 2.50
            add_box((0.0, sy, fz), (1.8, 0.12, 1.10), m_win)

    export_glb("apartment.glb")


# ---------------------------------------------------------
# 5. Riverside Streetlamp (街灯)
# ---------------------------------------------------------
def build_streetlamp():
    clear_scene()
    m_pole = make_mat("LampPole", (0.28, 0.36, 0.42), roughness=0.45, metallic=0.55)
    m_globe = make_mat(
        "LampGlobe", (1.0, 0.94, 0.72), roughness=0.18,
        emission=(1.0, 0.90, 0.55), emission_strength=1.4,
    )
    m_cap = make_mat("LampCap", (0.22, 0.28, 0.34), roughness=0.4, metallic=0.6)

    # Base pedestal
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.22, depth=0.45, location=(0, 0, 0.22))
    assign_mat(bpy.context.active_object, m_pole)
    set_flat_shading(bpy.context.active_object)

    # Tall tapered pole
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.09, depth=4.6, location=(0, 0, 2.55))
    assign_mat(bpy.context.active_object, m_pole)
    set_flat_shading(bpy.context.active_object)

    # Curved arm extending toward river (-X)
    add_box((-0.48, 0, 4.78), (1.05, 0.10, 0.10), m_pole, rot=(0, math.radians(-14), 0))

    # Glowing lamp globe & hood
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.26, location=(-0.92, 0, 4.74))
    assign_mat(bpy.context.active_object, m_globe)
    set_flat_shading(bpy.context.active_object)

    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.38, radius2=0.10, depth=0.20, location=(-0.92, 0, 5.02))
    assign_mat(bpy.context.active_object, m_cap)
    set_flat_shading(bpy.context.active_object)

    export_glb("streetlamp.glb")


# ---------------------------------------------------------
# 6. Urban Park / Street Broadleaf Tree (街路樹)
# ---------------------------------------------------------
def build_urban_tree():
    clear_scene()
    m_planter = make_mat("PlanterStone", (0.76, 0.77, 0.75), roughness=0.85)
    m_soil = make_mat("PlanterSoil", (0.42, 0.30, 0.20), roughness=0.92)
    m_trunk = make_mat("UrbanTrunk", (0.48, 0.32, 0.18), roughness=0.85)
    m_leaf1 = make_mat("UrbanLeaf1", (0.24, 0.74, 0.36), roughness=0.65)
    m_leaf2 = make_mat("UrbanLeaf2", (0.36, 0.84, 0.42), roughness=0.62)

    # Neat square curb planter
    add_box((0, 0, 0.16), (1.45, 1.45, 0.32), m_planter)
    add_box((0, 0, 0.24), (1.15, 1.15, 0.20), m_soil)

    # Trunk
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.20, depth=2.1, location=(0, 0, 1.25))
    assign_mat(bpy.context.active_object, m_trunk)
    set_flat_shading(bpy.context.active_object)

    # Full rounded low-poly canopy cluster
    puffs = [
        ((0, 0, 3.05), 1.35, m_leaf1),
        ((-0.68, 0.42, 2.75), 0.92, m_leaf2),
        ((0.72, -0.35, 2.80), 0.96, m_leaf2),
        ((0.15, 0.65, 3.45), 0.85, m_leaf2),
        ((-0.35, -0.58, 3.25), 0.82, m_leaf1),
    ]
    for loc, rad, mat in puffs:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rad, location=loc)
        assign_mat(bpy.context.active_object, mat)
        set_flat_shading(bpy.context.active_object)

    export_glb("urban_tree.glb")


# ---------------------------------------------------------
# 7. Residential Hedge & Low Fence (生垣とフェンス)
# ---------------------------------------------------------
def build_hedge_fence():
    clear_scene()
    m_hedge1 = make_mat("HedgeGreen1", (0.22, 0.68, 0.30), roughness=0.75)
    m_hedge2 = make_mat("HedgeGreen2", (0.30, 0.78, 0.36), roughness=0.72)
    m_post = make_mat("FencePost", (0.86, 0.88, 0.90), roughness=0.55)
    m_base = make_mat("FenceCurb", (0.72, 0.74, 0.75), roughness=0.85)

    # Concrete curb base
    add_box((0, 0, 0.16), (0.85, 5.2, 0.32), m_base)
    # Trimmed hedge body
    add_box((0, 0, 0.72), (0.78, 4.9, 0.86), m_hedge1)
    # Leafy tufts on top
    for ty in (-1.8, -0.6, 0.6, 1.8):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.44, location=(0.02, ty, 1.15))
        t = bpy.context.active_object
        t.scale = (0.95, 1.25, 0.68)
        assign_mat(t, m_hedge2)
        set_flat_shading(t)

    # Neat white fence posts & horizontal bar in front of hedge
    for py in (-2.35, 0.0, 2.35):
        add_box((-0.44, py, 0.62), (0.10, 0.10, 1.15), m_post)
    add_box((-0.44, 0.0, 0.98), (0.07, 4.8, 0.09), m_post)
    add_box((-0.44, 0.0, 0.56), (0.07, 4.8, 0.09), m_post)

    export_glb("hedge_fence.glb")


# ---------------------------------------------------------
# 8. Concrete Embankment Stairs (護岸の階段)
#    Placed on right bank (+X), descending from walkway toward river (-X)
# ---------------------------------------------------------
def build_bank_stairs():
    clear_scene()
    m_conc = make_mat("StairConcrete", (0.80, 0.82, 0.83), roughness=0.85)
    m_edge = make_mat("StairEdge", (0.64, 0.67, 0.70), roughness=0.82)
    m_rail = make_mat("StairRail", (0.92, 0.94, 0.96), roughness=0.38, metallic=0.45)

    steps = 7
    # Descends from x = +1.45, z = 1.50 down to x = -1.35, z = 0.06
    for i in range(steps):
        t = i / (steps - 1)
        sx = 1.35 - t * 2.55
        sz = 1.48 - t * 1.38
        add_box((sx, 0, sz * 0.5), (0.48, 3.0, sz + 0.18), m_conc)

    # Side concrete cheek walls
    for sy in (-1.58, 1.58):
        add_box((0.05, sy, 0.82), (3.1, 0.22, 1.65), m_edge)
        # Tubular metal handrail along slope
        add_box((0.05, sy, 1.68), (3.2, 0.08, 0.08), m_rail, rot=(0, math.radians(-28), 0))
        for rx, rz in ((-1.15, 0.68), (0.05, 1.32), (1.25, 1.96)):
            add_box((rx, sy, rz), (0.08, 0.08, 0.88), m_rail)

    export_glb("bank_stairs.glb")


# ---------------------------------------------------------
# 9. Obstacle: Urban Concrete Bridge Pier (コンクリートの橋脚)
# ---------------------------------------------------------
def build_bridge_pier():
    clear_scene()
    conc_tex = os.path.join(TEX_DIR, "concrete_embankment.png")
    if os.path.exists(conc_tex):
        m_conc = make_textured_mat("PierConcreteTex", conc_tex, roughness=0.80)
    else:
        m_conc = make_mat("PierConcrete", (0.76, 0.78, 0.80), roughness=0.82)

    m_wet = make_mat("PierWetBase", (0.44, 0.50, 0.48), roughness=0.72)
    m_cap = make_mat("PierCap", (0.86, 0.88, 0.90), roughness=0.76)
    m_yellow = make_mat("PierHazardYellow", (1.0, 0.82, 0.10), roughness=0.35)
    m_black = make_mat("PierHazardBlack", (0.14, 0.16, 0.18), roughness=0.55)
    m_beacon = make_mat(
        "PierWarningLight", (1.0, 0.42, 0.12), roughness=0.2,
        emission=(1.0, 0.42, 0.12), emission_strength=1.5,
    )

    # Sculpted hexagonal cutwater concrete pier shaft (elongated along Y = river flow)
    bm = bmesh.new()
    # Profile: pointed cutwater front (-Y) & rear (+Y), sturdy rectangular middle
    pts_2d = [
        (0.0, -2.15),
        (1.22, -1.25),
        (1.22, 1.25),
        (0.0, 2.15),
        (-1.22, 1.25),
        (-1.22, -1.25),
    ]
    z_levels = [-0.35, 0.55, 3.85]
    rings = []
    for z in z_levels:
        scale = 1.08 if z < 0.6 else 0.96
        rings.append([bm.verts.new((px * scale, py * scale, z)) for px, py in pts_2d])

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(len(pts_2d)):
            jn = (j + 1) % len(pts_2d)
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    bm.faces.new(rings[-1])

    mesh = bpy.data.meshes.new("BridgePierShaft")
    bm.to_mesh(mesh)
    bm.free()
    shaft = bpy.data.objects.new("BridgePierShaft", mesh)
    bpy.context.collection.objects.link(shaft)
    assign_mat(shaft, m_conc)
    set_flat_shading(shaft)
    add_box_uv(shaft, 0.35)

    # Dark wet waterline plinth (clearly wider than shaft)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=1.55, depth=0.68, location=(0, 0, 0.14))
    wet = bpy.context.active_object
    wet.scale = (1.06, 1.62, 1.0)
    assign_mat(wet, m_wet)
    set_flat_shading(wet)

    # Bold yellow-and-black hazard bumper bands at eye level (protruding cleanly around the shaft)
    for idx, hz in enumerate((0.86, 1.24, 1.62)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=1.42, depth=0.34, location=(0, 0, hz))
        band = bpy.context.active_object
        band.scale = (1.08, 1.66, 1.0)
        assign_mat(band, m_yellow if idx % 2 == 0 else m_black)
        set_flat_shading(band)

    # Heavy concrete pier cap beam on top
    add_box((0, 0, 4.18), (3.1, 4.5, 0.72), m_cap, uv_scale=0.35)

    # Glowing amber navigation warning light on the oncoming (-Y) nose
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.26, depth=0.44, location=(0, -2.18, 2.38))
    assign_mat(bpy.context.active_object, m_beacon)
    set_flat_shading(bpy.context.active_object)

    export_glb("bridge_pier.glb")


# ---------------------------------------------------------
# 10. Obstacle: Urban River Navigation Buoy (川ブイ)
# ---------------------------------------------------------
def build_river_buoy():
    clear_scene()
    m_orange = make_mat("BuoyOrange", (0.98, 0.34, 0.12), roughness=0.35)
    m_white = make_mat("BuoyWhite", (0.97, 0.97, 0.96), roughness=0.38)
    m_dark = make_mat("BuoySteel", (0.22, 0.26, 0.30), roughness=0.45, metallic=0.6)
    m_beacon = make_mat(
        "BuoyBeacon", (1.0, 0.86, 0.18), roughness=0.18,
        emission=(1.0, 0.80, 0.12), emission_strength=1.9,
    )

    # Wide buoyant floating drum base (striped orange & white)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=1.22, depth=0.65, location=(0, 0, 0.18))
    assign_mat(bpy.context.active_object, m_orange)
    set_flat_shading(bpy.context.active_object)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=1.10, depth=0.42, location=(0, 0, 0.68))
    assign_mat(bpy.context.active_object, m_white)
    set_flat_shading(bpy.context.active_object)

    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=1.08, radius2=0.58, depth=0.45, location=(0, 0, 1.10))
    assign_mat(bpy.context.active_object, m_orange)
    set_flat_shading(bpy.context.active_object)

    # 4-strut tapered steel beacon tower
    for i in range(4):
        ang = (math.pi * 0.5) * i + math.pi * 0.25
        sx = math.cos(ang) * 0.34
        sy = math.sin(ang) * 0.34
        add_box((sx, sy, 1.98), (0.10, 0.10, 1.55), m_dark, rot=(sy * 0.36, -sx * 0.36, 0))

    # Top platform & solar collar
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.44, depth=0.16, location=(0, 0, 2.72))
    assign_mat(bpy.context.active_object, m_white)
    set_flat_shading(bpy.context.active_object)

    # Bright glowing amber beacon lantern on top
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.34, location=(0, 0, 3.08))
    assign_mat(bpy.context.active_object, m_beacon)
    set_flat_shading(bpy.context.active_object)

    export_glb("river_buoy.glb")


if __name__ == "__main__":
    build_house_a()
    build_house_b()
    build_house_c()
    build_apartment()
    build_streetlamp()
    build_urban_tree()
    build_hedge_fence()
    build_bank_stairs()
    build_bridge_pier()
    build_river_buoy()
    print("All residential models built successfully.")
