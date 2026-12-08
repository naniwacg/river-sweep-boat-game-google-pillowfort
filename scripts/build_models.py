import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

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


def make_textured_mat(name, image_path, roughness=0.75, metallic=0.0, tint=None):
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
        mix.inputs["Factor"].default_value = 0.35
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


def add_box_uv(obj, scale=1.0):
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
# 1. River Clean-up Boat (faces +Y in Blender => -Z in Three.js)
# ---------------------------------------------------------
def build_boat():
    clear_scene()
    m_hull = make_mat("HullWhite", (0.95, 0.96, 0.94), roughness=0.35)
    m_stripe = make_mat("HullTeal", (0.06, 0.62, 0.78), roughness=0.32)
    m_deck = make_mat("DeckWarm", (0.86, 0.74, 0.56), roughness=0.55)
    m_cabin = make_mat("CabinYellow", (0.98, 0.78, 0.16), roughness=0.35)
    m_glass = make_mat("CabinGlass", (0.10, 0.28, 0.42), roughness=0.12, metallic=0.25)
    m_orange = make_mat("SafetyOrange", (0.96, 0.36, 0.10), roughness=0.38)
    m_dark = make_mat("DarkMetal", (0.18, 0.22, 0.26), roughness=0.45, metallic=0.6)
    m_net = make_mat("ScoopNet", (0.16, 0.78, 0.56), roughness=0.5)
    m_beacon = make_mat("EcoBeacon", (0.2, 0.95, 0.65), roughness=0.2, emission=(0.2, 0.95, 0.65), emission_strength=1.5)

    # Custom sculpted low-poly hull using bmesh
    bm = bmesh.new()
    # Cross-sections along Y (stern=-1.75 to bow=+2.15)
    sections = [
        # (y, half_w_bottom, half_w_top, z_bottom, z_top)
        (-1.75, 0.72, 0.95, -0.18, 0.52),
        (-0.85, 0.88, 1.12, -0.24, 0.55),
        (0.35,  0.88, 1.14, -0.24, 0.58),
        (1.35,  0.55, 0.84, -0.15, 0.64),
        (2.10,  0.04, 0.12,  0.08, 0.72),
    ]
    rings = []
    for y, wb, wt, zb, zt in sections:
        pts = [
            (-wb, y, zb),
            (wb, y, zb),
            (wt, y, zt),
            (-wt, y, zt),
        ]
        rings.append([bm.verts.new(p) for p in pts])

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))

    # Cap stern and bow
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    hull_mesh = bpy.data.meshes.new("BoatHull")
    bm.to_mesh(hull_mesh)
    bm.free()
    hull_obj = bpy.data.objects.new("BoatHull", hull_mesh)
    bpy.context.collection.objects.link(hull_obj)
    assign_mat(hull_obj, m_hull)
    set_flat_shading(hull_obj)
    add_box_uv(hull_obj, 0.5)

    # Teal trim gunwale stripe along sides
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(side * 1.06, -0.1, 0.42))
        st = bpy.context.active_object
        st.scale = (0.14, 2.7, 0.16)
        assign_mat(st, m_stripe)
        set_flat_shading(st)

    # Deck floor
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.25, 0.56))
    deck = bpy.context.active_object
    deck.scale = (1.65, 2.6, 0.08)
    assign_mat(deck, m_deck)
    set_flat_shading(deck)

    # Trash storage bin in the back deck
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.15, 0.82))
    bin_box = bpy.context.active_object
    bin_box.scale = (1.28, 0.85, 0.48)
    assign_mat(bin_box, m_stripe)
    set_flat_shading(bin_box)

    # Cabin body
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.15, 1.05))
    cabin = bpy.context.active_object
    cabin.scale = (1.32, 1.35, 0.92)
    assign_mat(cabin, m_cabin)
    set_flat_shading(cabin)

    # Cabin roof visor
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.22, 1.56))
    roof = bpy.context.active_object
    roof.scale = (1.44, 1.55, 0.12)
    assign_mat(roof, m_hull)
    set_flat_shading(roof)

    # Front windshield & side windows
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.81, 1.15))
    ws = bpy.context.active_object
    ws.scale = (1.10, 0.08, 0.48)
    ws.rotation_euler = (math.radians(-10), 0, 0)
    assign_mat(ws, m_glass)
    set_flat_shading(ws)

    for side in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(side * 0.66, 0.2, 1.16))
        sw = bpy.context.active_object
        sw.scale = (0.06, 0.88, 0.42)
        assign_mat(sw, m_glass)
        set_flat_shading(sw)

    # Roof eco-beacon light & mast
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.06, depth=0.45, location=(0, -0.15, 1.82))
    mast = bpy.context.active_object
    assign_mat(mast, m_dark)
    set_flat_shading(mast)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.14, location=(0, -0.15, 2.08))
    beacon = bpy.context.active_object
    assign_mat(beacon, m_beacon)
    set_flat_shading(beacon)

    # Twin front trash-scooping collector arms (distinctive clean-up boat silhouette!)
    for side in (-1, 1):
        # Diagonal arm extending forward from bow sides
        bpy.ops.mesh.primitive_cube_add(size=1, location=(side * 1.15, 2.15, 0.25))
        arm = bpy.context.active_object
        arm.scale = (0.14, 1.55, 0.22)
        arm.rotation_euler = (0, 0, side * math.radians(-20))
        assign_mat(arm, m_cabin)
        set_flat_shading(arm)

        # Orange float pontoon at tip of arm
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.18, depth=0.72, location=(side * 1.42, 2.75, 0.14))
        flt = bpy.context.active_object
        flt.rotation_euler = (math.radians(90), 0, 0)
        assign_mat(flt, m_orange)
        set_flat_shading(flt)

    # Green collector scoop bar / conveyor ramp between bow arms
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 2.35, 0.12))
    scoop = bpy.context.active_object
    scoop.scale = (2.35, 0.55, 0.08)
    scoop.rotation_euler = (math.radians(-12), 0, 0)
    assign_mat(scoop, m_net)
    set_flat_shading(scoop)

    # Orange life-buoys on cabin sides
    for side in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=10, minor_segments=6,
            major_radius=0.22, minor_radius=0.065,
            location=(side * 0.72, -0.25, 0.88),
            rotation=(0, math.radians(90), 0),
        )
        buoy = bpy.context.active_object
        assign_mat(buoy, m_orange)
        set_flat_shading(buoy)

    # Rear engine block & propeller housing
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.85, 0.28))
    eng = bpy.context.active_object
    eng.scale = (0.45, 0.32, 0.52)
    assign_mat(eng, m_dark)
    set_flat_shading(eng)

    export_glb("boat.glb")


# ---------------------------------------------------------
# 2. Trash: Plastic PET Bottle (+10)
# ---------------------------------------------------------
def build_trash_bottle():
    clear_scene()
    m_plastic = make_mat("BottleCyan", (0.52, 0.90, 1.0), roughness=0.15)
    m_label = make_mat("BottleLabel", (0.98, 0.98, 0.98), roughness=0.45)
    m_cap = make_mat("BottleCap", (0.08, 0.45, 0.95), roughness=0.3)

    # Main cylinder body
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.26, depth=0.78, location=(0, 0, 0.25))
    body = bpy.context.active_object
    body.rotation_euler = (math.radians(78), 0, math.radians(25))
    assign_mat(body, m_plastic)
    set_flat_shading(body)

    # Label band
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.275, depth=0.28, location=(0, 0, 0.25))
    lbl = bpy.context.active_object
    lbl.rotation_euler = (math.radians(78), 0, math.radians(25))
    assign_mat(lbl, m_label)
    set_flat_shading(lbl)

    # Neck & Cap
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.24, radius2=0.10, depth=0.24, location=(0.20, 0.43, 0.35))
    neck = bpy.context.active_object
    neck.rotation_euler = (math.radians(78), 0, math.radians(25))
    assign_mat(neck, m_plastic)
    set_flat_shading(neck)

    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.115, depth=0.14, location=(0.27, 0.58, 0.38))
    cap = bpy.context.active_object
    cap.rotation_euler = (math.radians(78), 0, math.radians(25))
    assign_mat(cap, m_cap)
    set_flat_shading(cap)

    export_glb("trash_bottle.glb")


# ---------------------------------------------------------
# 3. Trash: Soda Can (+20)
# ---------------------------------------------------------
def build_trash_can():
    clear_scene()
    m_red = make_mat("CanCoral", (0.96, 0.22, 0.24), roughness=0.28, metallic=0.35)
    m_stripe = make_mat("CanStripe", (1.0, 0.92, 0.28), roughness=0.3, metallic=0.2)
    m_silver = make_mat("CanSilver", (0.85, 0.88, 0.92), roughness=0.2, metallic=0.8)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.30, depth=0.72, location=(0, 0, 0.26))
    can = bpy.context.active_object
    can.rotation_euler = (math.radians(82), math.radians(10), math.radians(-20))
    assign_mat(can, m_red)
    set_flat_shading(can)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.31, depth=0.18, location=(0, 0, 0.26))
    band = bpy.context.active_object
    band.rotation_euler = (math.radians(82), math.radians(10), math.radians(-20))
    assign_mat(band, m_stripe)
    set_flat_shading(band)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10, radius=0.26, depth=0.08,
            location=(s * 0.12, s * 0.34, 0.26 + s * 0.05),
        )
        rim = bpy.context.active_object
        rim.rotation_euler = (math.radians(82), math.radians(10), math.radians(-20))
        assign_mat(rim, m_silver)
        set_flat_shading(rim)

    export_glb("trash_can.glb")


# ---------------------------------------------------------
# 4. Trash: Floating Old Tire (+50, high-value bulky trash)
# ---------------------------------------------------------
def build_trash_tire():
    clear_scene()
    m_rubber = make_mat("TireRubber", (0.14, 0.15, 0.18), roughness=0.75)
    m_rim = make_mat("TireGoldRim", (0.98, 0.72, 0.15), roughness=0.32, metallic=0.5)

    bpy.ops.mesh.primitive_torus_add(
        major_segments=12, minor_segments=8,
        major_radius=0.55, minor_radius=0.24,
        location=(0, 0, 0.22),
        rotation=(math.radians(14), math.radians(-8), 0),
    )
    tire = bpy.context.active_object
    assign_mat(tire, m_rubber)
    set_flat_shading(tire)

    bpy.ops.mesh.primitive_torus_add(
        major_segments=12, minor_segments=6,
        major_radius=0.35, minor_radius=0.07,
        location=(0, 0, 0.22),
        rotation=(math.radians(14), math.radians(-8), 0),
    )
    rim = bpy.context.active_object
    assign_mat(rim, m_rim)
    set_flat_shading(rim)

    export_glb("trash_tire.glb")


# ---------------------------------------------------------
# 5a. Obstacle: Natural Low-Poly Rocky Outcrop / Reef (岩場)
# ---------------------------------------------------------
def _create_faceted_rock(name, radius, scale_vec, loc, rot_deg, mat, seed_offset=0.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=radius)
    for v in bm.verts:
        p = v.co
        # Deterministic angular crag displacement for crisp low-poly rock facets
        n1 = math.sin(p.x * 2.9 + seed_offset) * math.cos(p.y * 2.5 - seed_offset * 0.7)
        n2 = math.sin(p.z * 3.4 + p.x * 1.8 + seed_offset * 1.3)
        factor = 1.0 + 0.22 * n1 + 0.14 * n2
        v.co.x *= factor * scale_vec[0]
        v.co.y *= factor * scale_vec[1]
        v.co.z *= factor * scale_vec[2]
        # Flatten underside slightly below waterline and sharpen upper ridge
        if v.co.z < -0.25:
            v.co.z = -0.25 + (v.co.z + 0.25) * 0.35
        elif v.co.z > radius * scale_vec[2] * 0.45:
            v.co.x *= 0.84
            v.co.y *= 0.84
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    assign_mat(obj, mat)
    set_flat_shading(obj)
    add_box_uv(obj, 0.4)
    return obj


def build_rock_reef():
    clear_scene()
    m_rock_dark = make_mat("ReefRockWet", (0.30, 0.35, 0.38), roughness=0.72)
    m_rock_mid = make_mat("ReefRockMain", (0.48, 0.51, 0.52), roughness=0.84)
    m_rock_light = make_mat("ReefRockLight", (0.62, 0.64, 0.61), roughness=0.86)
    m_moss = make_mat("ReefMoss", (0.26, 0.56, 0.24), roughness=0.88)

    # Submerged/waterline dark wet reef shelf anchoring the cluster
    _create_faceted_rock(
        "ReefBase", 1.15, (1.35, 1.55, 0.45), (0.0, 0.0, 0.08), (0, 0, 12), m_rock_dark, seed_offset=0.5
    )

    # Tall central jagged crag
    _create_faceted_rock(
        "ReefPeakMain", 1.0, (1.02, 1.18, 1.95), (-0.08, -0.05, 1.05), (8, -6, 22), m_rock_mid, seed_offset=1.7
    )

    # Secondary leaning rock spire (rear-right)
    _create_faceted_rock(
        "ReefPeakSide", 0.82, (0.95, 1.05, 1.48), (0.78, -0.68, 0.72), (-10, 14, -35), m_rock_light, seed_offset=3.1
    )

    # Front-left jagged boulder facing oncoming boat
    _create_faceted_rock(
        "ReefBoulderFL", 0.76, (1.05, 1.12, 1.05), (-0.82, 0.85, 0.48), (12, -14, 48), m_rock_mid, seed_offset=4.8
    )

    # Front-right low reef rock
    _create_faceted_rock(
        "ReefBoulderFR", 0.62, (1.15, 0.95, 0.78), (0.72, 0.98, 0.28), (-6, 10, 15), m_rock_dark, seed_offset=6.2
    )

    # Rear-left shoulder rock
    _create_faceted_rock(
        "ReefBoulderBL", 0.68, (1.0, 1.05, 0.92), (-0.75, -0.95, 0.40), (-14, -8, -20), m_rock_light, seed_offset=7.9
    )

    # Small vibrant moss patches on rock ledges for color harmony with riverbanks
    moss_spots = [
        ((-0.42, 0.35, 1.25), (0.42, 0.36, 0.16), (12, -18, 25)),
        ((0.55, -0.35, 1.12), (0.36, 0.32, 0.14), (-8, 14, -15)),
        ((-0.85, 0.72, 0.95), (0.30, 0.28, 0.12), (10, -10, 40)),
    ]
    for idx, (loc, sc, rot) in enumerate(moss_spots):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=loc)
        ms = bpy.context.active_object
        ms.name = f"ReefMoss_{idx}"
        ms.scale = sc
        ms.rotation_euler = tuple(math.radians(a) for a in rot)
        assign_mat(ms, m_moss)
        set_flat_shading(ms)

    export_glb("rock_reef.glb")


# ---------------------------------------------------------
# 5b. Obstacle: Natural Low-Poly River Sandbar / Island (中洲)
# ---------------------------------------------------------
def _create_mound(name, rx, ry, h_top, z_base, mat, seed_offset=0.0):
    bm = bmesh.new()
    segs = 14
    ring_verts = []
    # Bottom skirt slightly below water -> mid slope -> upper flat-ish crown
    ring_specs = [
        (1.06, z_base),
        (0.86, z_base + h_top * 0.55),
        (0.54, z_base + h_top * 0.92),
    ]
    for r_idx, (r_scale, z_val) in enumerate(ring_specs):
        verts = []
        for s in range(segs):
            ang = (2.0 * math.pi * s) / segs
            wobble = 1.0 + 0.10 * math.sin(ang * 3.0 + seed_offset) + 0.06 * math.cos(ang * 5.0 - seed_offset)
            x = math.cos(ang) * rx * r_scale * wobble
            y = math.sin(ang) * ry * r_scale * wobble
            z = z_val + (0.05 * math.sin(ang * 2.0 + seed_offset) if r_idx > 0 else 0.0)
            verts.append(bm.verts.new((x, y, z)))
        ring_verts.append(verts)

    # Connect rings
    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    # Top center vertex for gentle low-poly crown
    top_v = bm.verts.new((0.0, 0.0, z_base + h_top))
    top_ring = ring_verts[-1]
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((top_ring[s], top_ring[sn], top_v))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    assign_mat(obj, mat)
    set_flat_shading(obj)
    add_box_uv(obj, 0.35)
    return obj


def build_sandbar():
    clear_scene()
    m_sand_wet = make_mat("SandbarWet", (0.76, 0.62, 0.40), roughness=0.82)
    m_sand_dry = make_mat("SandbarDry", (0.92, 0.81, 0.56), roughness=0.88)
    m_grass = make_mat("SandbarGrass", (0.36, 0.74, 0.30), roughness=0.80)
    m_bush1 = make_mat("SandbarBush1", (0.22, 0.66, 0.28), roughness=0.72)
    m_bush2 = make_mat("SandbarBush2", (0.34, 0.78, 0.32), roughness=0.70)
    m_trunk = make_mat("SandbarTrunk", (0.48, 0.30, 0.16), roughness=0.85)
    m_leaf1 = make_mat("SandbarLeaf1", (0.20, 0.68, 0.28), roughness=0.65)
    m_leaf2 = make_mat("SandbarLeaf2", (0.30, 0.78, 0.32), roughness=0.65)
    m_leaf3 = make_mat("SandbarLeaf3", (0.42, 0.86, 0.34), roughness=0.62)
    m_pebble = make_mat("SandbarPebble", (0.58, 0.60, 0.56), roughness=0.85)

    # Outer wet sandy shoal emerging from the river
    _create_mound("SandbarShoal", 1.72, 2.42, 0.62, -0.22, m_sand_wet, seed_offset=0.8)

    # Dry warm sandy beach mound
    _create_mound("SandbarBeach", 1.46, 2.04, 0.52, 0.16, m_sand_dry, seed_offset=1.9)

    # Raised vibrant grassy turf cap
    _create_mound("SandbarTurf", 1.12, 1.56, 0.40, 0.48, m_grass, seed_offset=2.7)

    # Small stylized low-poly pine tree (matches riverside pine trees)
    tx, ty, tz = 0.22, -0.32, 0.80
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.16, depth=1.05, location=(tx, ty, tz + 0.45))
    trunk = bpy.context.active_object
    assign_mat(trunk, m_trunk)
    set_flat_shading(trunk)

    tree_tiers = [
        (0.95, 1.32, tz + 1.22, m_leaf1),
        (0.72, 1.12, tz + 1.90, m_leaf2),
        (0.46, 0.92, tz + 2.48, m_leaf3),
    ]
    for r, h, z_pos, mat in tree_tiers:
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=r, radius2=0.05, depth=h, location=(tx, ty, z_pos))
        c = bpy.context.active_object
        assign_mat(c, mat)
        set_flat_shading(c)

    # Low-poly leafy bushes on the grassy mound
    bushes = [
        ((-0.42, 0.52, 0.94), (0.48, 0.52, 0.38), m_bush1),
        ((-0.10, 0.82, 0.84), (0.36, 0.38, 0.30), m_bush2),
        ((0.46, 0.58, 0.82), (0.34, 0.36, 0.28), m_bush2),
    ]
    for loc, sc, mat in bushes:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=loc)
        b = bpy.context.active_object
        b.scale = sc
        assign_mat(b, mat)
        set_flat_shading(b)

    # Small river stones tucked onto the sandy shoreline
    pebbles = [
        ((-0.88, -0.85, 0.38), (0.36, 0.30, 0.22), (0, 0, 20)),
        ((-0.62, -1.18, 0.30), (0.24, 0.22, 0.16), (0, 0, -35)),
        ((0.78, 1.15, 0.30), (0.30, 0.26, 0.18), (0, 0, 45)),
    ]
    for loc, sc, rot in pebbles:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=loc)
        pb = bpy.context.active_object
        pb.scale = sc
        pb.rotation_euler = tuple(math.radians(a) for a in rot)
        assign_mat(pb, m_pebble)
        set_flat_shading(pb)

    export_glb("sandbar.glb")


# ---------------------------------------------------------
# 6a. Start Riverside Dock (スタートの船着き場, right bank +X)
# ---------------------------------------------------------
def _build_dock_base(length_y, x_water, x_bank, plank_count, m_piling, m_beam, m_plank_a, m_plank_b, m_rubber, m_metal, m_rope):
    deck_z = 0.72
    half_y = length_y * 0.5
    deck_w = x_bank - x_water
    deck_cx = (x_water + x_bank) * 0.5

    # Wooden pilings along water edge and bank side
    num_piles = 4 if length_y < 11.0 else 5
    for i in range(num_piles):
        py = -half_y + 0.8 + (length_y - 1.6) * (i / (num_piles - 1))
        for px, top_z in ((x_water + 0.32, 1.48), (x_bank - 0.35, 1.15)):
            h = top_z + 1.2
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=8, radius=0.22, depth=h,
                location=(px, py, -1.2 + h * 0.5),
            )
            pile = bpy.context.active_object
            assign_mat(pile, m_piling)
            set_flat_shading(pile)

            # Cap ring on tall water-side mooring pilings
            if px < deck_cx:
                bpy.ops.mesh.primitive_cylinder_add(
                    vertices=8, radius=0.25, depth=0.10,
                    location=(px, py, top_z + 0.03),
                )
                cap = bpy.context.active_object
                assign_mat(cap, m_beam)
                set_flat_shading(cap)

                # Coiled mooring rope around outer pilings
                if i == 0 or i == num_piles - 1:
                    for r_off in (0.0, 0.10, 0.20):
                        bpy.ops.mesh.primitive_torus_add(
                            major_segments=10, minor_segments=6,
                            major_radius=0.25, minor_radius=0.055,
                            location=(px, py, 1.05 + r_off),
                        )
                        rp = bpy.context.active_object
                        assign_mat(rp, m_rope)
                        set_flat_shading(rp)

    # Longitudinal support stringers under planks
    for sx in (x_water + 0.45, deck_cx, x_bank - 0.45):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx, 0, deck_z - 0.16))
        st = bpy.context.active_object
        st.scale = (0.28, length_y - 0.2, 0.22)
        assign_mat(st, m_beam)
        set_flat_shading(st)

    # Individual low-poly wooden deck planks
    plank_pitch = length_y / plank_count
    plank_y = plank_pitch * 0.88
    for i in range(plank_count):
        py = -half_y + plank_pitch * (i + 0.5)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(deck_cx, py, deck_z))
        pl = bpy.context.active_object
        pl.scale = (deck_w, plank_y, 0.14)
        assign_mat(pl, m_plank_a if i % 2 == 0 else m_plank_b)
        set_flat_shading(pl)

    # Water-side edge curb beam
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x_water + 0.12, 0, deck_z + 0.08))
    curb = bpy.context.active_object
    curb.scale = (0.20, length_y, 0.12)
    assign_mat(curb, m_beam)
    set_flat_shading(curb)

    # Rubber tire fenders hanging along the water-facing side
    fender_count = 4 if length_y < 11.0 else 5
    for i in range(fender_count):
        fy = -half_y + 1.3 + (length_y - 2.6) * (i / (fender_count - 1))
        bpy.ops.mesh.primitive_torus_add(
            major_segments=10, minor_segments=6,
            major_radius=0.26, minor_radius=0.10,
            location=(x_water - 0.06, fy, 0.44),
            rotation=(0, math.radians(90), 0),
        )
        fend = bpy.context.active_object
        assign_mat(fend, m_rubber)
        set_flat_shading(fend)

    # Cast-iron mooring bollards on deck
    for by in (-half_y * 0.55, half_y * 0.55):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.16, depth=0.10, location=(x_water + 0.65, by, deck_z + 0.11))
        base = bpy.context.active_object
        assign_mat(base, m_metal)
        set_flat_shading(base)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.11, depth=0.34, location=(x_water + 0.65, by, deck_z + 0.28))
        post = bpy.context.active_object
        assign_mat(post, m_metal)
        set_flat_shading(post)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.17, depth=0.08, location=(x_water + 0.65, by, deck_z + 0.44))
        top = bpy.context.active_object
        assign_mat(top, m_metal)
        set_flat_shading(top)

    # Wooden gangway ramp connecting pier deck to grassy riverbank (x_bank -> x_bank + 3.4, z=0.72 -> 1.42)
    ramp_len = 3.5
    ramp_w = 3.2
    ramp_cx = x_bank + ramp_len * 0.48
    ramp_cz = 1.07
    ramp_angle = math.atan2(0.70, ramp_len)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(ramp_cx, 0, ramp_cz))
    ramp = bpy.context.active_object
    ramp.scale = (ramp_len + 0.3, ramp_w, 0.14)
    ramp.rotation_euler = (0, -ramp_angle, 0)
    assign_mat(ramp, m_plank_a)
    set_flat_shading(ramp)

    # Ramp handrails & posts
    for side in (-1, 1):
        ry = side * (ramp_w * 0.5 - 0.1)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(ramp_cx, ry, ramp_cz + 0.88))
        rail = bpy.context.active_object
        rail.scale = (ramp_len + 0.2, 0.12, 0.12)
        rail.rotation_euler = (0, -ramp_angle, 0)
        assign_mat(rail, m_beam)
        set_flat_shading(rail)
        for t in (0.15, 0.52, 0.88):
            rx = x_bank + ramp_len * t
            rz = 0.72 + 0.70 * t
            bpy.ops.mesh.primitive_cube_add(size=1, location=(rx, ry, rz + 0.46))
            rp = bpy.context.active_object
            rp.scale = (0.13, 0.13, 0.92)
            assign_mat(rp, m_piling)
            set_flat_shading(rp)


def build_start_dock():
    clear_scene()
    m_piling = make_mat("DockPiling", (0.34, 0.21, 0.12), roughness=0.88)
    m_beam = make_mat("DockBeam", (0.48, 0.30, 0.16), roughness=0.82)
    m_plank_a = make_mat("DockPlankA", (0.76, 0.53, 0.28), roughness=0.76)
    m_plank_b = make_mat("DockPlankB", (0.69, 0.46, 0.24), roughness=0.78)
    m_rubber = make_mat("DockRubber", (0.15, 0.17, 0.20), roughness=0.72)
    m_metal = make_mat("DockIron", (0.24, 0.28, 0.32), roughness=0.45, metallic=0.65)
    m_rope = make_mat("DockRope", (0.88, 0.78, 0.54), roughness=0.85)
    m_teal = make_mat("DockTeal", (0.08, 0.68, 0.82), roughness=0.38)
    m_white = make_mat("DockWhite", (0.96, 0.96, 0.94), roughness=0.4)
    m_orange = make_mat("DockOrange", (0.96, 0.36, 0.10), roughness=0.38)
    m_lantern = make_mat("DockLantern", (1.0, 0.86, 0.42), roughness=0.2, emission=(1.0, 0.82, 0.32), emission_strength=1.6)

    _build_dock_base(
        length_y=10.4, x_water=7.8, x_bank=12.4, plank_count=18,
        m_piling=m_piling, m_beam=m_beam, m_plank_a=m_plank_a, m_plank_b=m_plank_b,
        m_rubber=m_rubber, m_metal=m_metal, m_rope=m_rope,
    )

    # Charming riverside lantern post & teal departure pennant at front-bank corner (+Y is ahead)
    post_x, post_y = 11.7, 3.6
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.14, depth=4.4, location=(post_x, post_y, 2.9))
    lpost = bpy.context.active_object
    assign_mat(lpost, m_piling)
    set_flat_shading(lpost)

    # Crossarm with warm hanging lantern
    bpy.ops.mesh.primitive_cube_add(size=1, location=(post_x - 0.55, post_y, 3.95))
    arm = bpy.context.active_object
    arm.scale = (1.15, 0.14, 0.14)
    assign_mat(arm, m_beam)
    set_flat_shading(arm)

    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.22, depth=0.42, location=(post_x - 1.0, post_y, 3.62))
    lantern = bpy.context.active_object
    assign_mat(lantern, m_lantern)
    set_flat_shading(lantern)

    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.34, radius2=0.06, depth=0.24, location=(post_x - 1.0, post_y, 3.92))
    lcap = bpy.context.active_object
    assign_mat(lcap, m_metal)
    set_flat_shading(lcap)

    # Fluttering teal departure pennant flag at top of post
    bpy.ops.mesh.primitive_cone_add(
        vertices=3, radius1=0.45, radius2=0.03, depth=1.6,
        location=(post_x - 0.82, post_y, 4.75),
        rotation=(0, math.radians(-90), 0),
    )
    flag = bpy.context.active_object
    flag.scale = (1.0, 0.14, 1.0)
    assign_mat(flag, m_teal)
    set_flat_shading(flag)

    # Small wooden dockside storage crate & orange lifebuoy on rear corner
    bpy.ops.mesh.primitive_cube_add(size=1, location=(11.5, -3.5, 1.18))
    crate = bpy.context.active_object
    crate.scale = (0.95, 1.1, 0.78)
    assign_mat(crate, m_beam)
    set_flat_shading(crate)

    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.10, depth=1.6, location=(11.7, -2.3, 1.52))
    bpost = bpy.context.active_object
    assign_mat(bpost, m_white)
    set_flat_shading(bpost)

    bpy.ops.mesh.primitive_torus_add(
        major_segments=10, minor_segments=6,
        major_radius=0.34, minor_radius=0.10,
        location=(11.52, -2.3, 1.75),
        rotation=(0, math.radians(90), 0),
    )
    buoy = bpy.context.active_object
    assign_mat(buoy, m_orange)
    set_flat_shading(buoy)

    # Wooden signboard backing frame (faces -Y in Blender = +Z in Three.js)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(10.55, 3.6, 2.45))
    sframe = bpy.context.active_object
    sframe.scale = (2.35, 0.16, 0.96)
    assign_mat(sframe, m_beam)
    set_flat_shading(sframe)

    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.10, depth=1.8, location=(9.55, 3.6, 1.62))
    spost2 = bpy.context.active_object
    assign_mat(spost2, m_piling)
    set_flat_shading(spost2)

    export_glb("start_dock.glb")


# ---------------------------------------------------------
# 6b. Goal Riverside Dock (ゴールの船着き場, right bank +X)
# ---------------------------------------------------------
def build_goal_dock():
    clear_scene()
    m_piling = make_mat("GoalDockPiling", (0.34, 0.21, 0.12), roughness=0.88)
    m_beam = make_mat("GoalDockBeam", (0.48, 0.30, 0.16), roughness=0.82)
    m_plank_a = make_mat("GoalDockPlankA", (0.78, 0.56, 0.30), roughness=0.74)
    m_plank_b = make_mat("GoalDockPlankB", (0.70, 0.48, 0.25), roughness=0.76)
    m_rubber = make_mat("GoalDockRubber", (0.15, 0.17, 0.20), roughness=0.72)
    m_metal = make_mat("GoalDockIron", (0.24, 0.28, 0.32), roughness=0.45, metallic=0.65)
    m_rope = make_mat("GoalDockRope", (0.88, 0.78, 0.54), roughness=0.85)
    m_red = make_mat("GoalRed", (0.95, 0.22, 0.22), roughness=0.35)
    m_white = make_mat("GoalWhite", (0.98, 0.98, 0.96), roughness=0.35)
    m_gold = make_mat("GoalGold", (1.0, 0.78, 0.14), roughness=0.25, metallic=0.35, emission=(1.0, 0.72, 0.1), emission_strength=0.55)
    m_lantern = make_mat("GoalLantern", (1.0, 0.88, 0.42), roughness=0.2, emission=(1.0, 0.84, 0.30), emission_strength=1.9)
    flag_mats = [
        make_mat("GoalFlag0", (0.98, 0.25, 0.28), roughness=0.4),
        make_mat("GoalFlag1", (1.0, 0.82, 0.12), roughness=0.4),
        make_mat("GoalFlag2", (0.14, 0.82, 0.92), roughness=0.4),
        make_mat("GoalFlag3", (0.25, 0.86, 0.42), roughness=0.4),
        make_mat("GoalFlag4", (0.98, 0.52, 0.12), roughness=0.4),
    ]

    _build_dock_base(
        length_y=12.0, x_water=7.8, x_bank=12.8, plank_count=22,
        m_piling=m_piling, m_beam=m_beam, m_plank_a=m_plank_a, m_plank_b=m_plank_b,
        m_rubber=m_rubber, m_metal=m_metal, m_rope=m_rope,
    )

    # Festive red-and-white striped goal archway standing ON the dock (facing approaching boat at -Y)
    arch_y = -4.6
    for px in (8.35, 12.25):
        for seg in range(5):
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=8, radius=0.28, depth=1.12,
                location=(px, arch_y, 1.32 + seg * 1.08),
            )
            p = bpy.context.active_object
            assign_mat(p, m_white if seg % 2 == 0 else m_red)
            set_flat_shading(p)

        # Golden finial orb on top of each arch post
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.46, location=(px, arch_y, 6.72))
        orb = bpy.context.active_object
        assign_mat(orb, m_gold)
        set_flat_shading(orb)

    # Overhead banner beam spanning the dock width (X = 8.35..12.25)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(10.30, arch_y, 5.85))
    beam = bpy.context.active_object
    beam.scale = (4.65, 0.36, 1.25)
    assign_mat(beam, m_white)
    set_flat_shading(beam)

    # Red trim bars on top and bottom of banner beam
    for z_off in (-0.65, 0.65):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(10.30, arch_y, 5.85 + z_off))
        trim = bpy.context.active_object
        trim.scale = (4.75, 0.42, 0.16)
        assign_mat(trim, m_red)
        set_flat_shading(trim)

    # Glowing golden star emblem crowning the dock goal sign
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.72, location=(10.30, arch_y, 7.25))
    star = bpy.context.active_object
    star.scale = (1.25, 0.42, 1.25)
    assign_mat(star, m_gold)
    set_flat_shading(star)

    # Hanging festive pennants under the dock arch
    for i in range(6):
        fx = 8.75 + (3.1 * i) / 5.0
        bpy.ops.mesh.primitive_cone_add(
            vertices=3, radius1=0.34, radius2=0.02, depth=0.78,
            location=(fx, arch_y, 4.78),
            rotation=(math.radians(180), 0, 0),
        )
        fl = bpy.context.active_object
        fl.scale = (1.0, 0.16, 1.0)
        assign_mat(fl, flag_mats[i % len(flag_mats)])
        set_flat_shading(fl)

    # Tall landmark goal flagpole & beacon lantern at center-bank of the dock (unmistakable from far away!)
    flag_x, flag_y = 12.2, 1.2
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.16, depth=8.6, location=(flag_x, flag_y, 5.0))
    fpole = bpy.context.active_object
    assign_mat(fpole, m_white)
    set_flat_shading(fpole)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.48, location=(flag_x, flag_y, 9.45))
    fbeacon = bpy.context.active_object
    assign_mat(fbeacon, m_lantern)
    set_flat_shading(fbeacon)

    # Large bold red & gold pennant banner flying toward the river (-X)
    bpy.ops.mesh.primitive_cone_add(
        vertices=3, radius1=0.95, radius2=0.06, depth=3.4,
        location=(flag_x - 1.75, flag_y, 8.25),
        rotation=(0, math.radians(-90), 0),
    )
    big_flag = bpy.context.active_object
    big_flag.scale = (1.0, 0.14, 1.0)
    assign_mat(big_flag, m_red)
    set_flat_shading(big_flag)

    # Rear lantern post + festive pennant string along the dock
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.18, depth=4.6, location=(12.25, 4.6, 3.0))
    rpost = bpy.context.active_object
    assign_mat(rpost, m_white)
    set_flat_shading(rpost)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.36, location=(12.25, 4.6, 5.45))
    rorb = bpy.context.active_object
    assign_mat(rorb, m_gold)
    set_flat_shading(rorb)

    # Festive pennants strung along the bank edge of the dock
    for i in range(8):
        fy = -3.8 + (7.6 * i) / 7.0
        bpy.ops.mesh.primitive_cone_add(
            vertices=3, radius1=0.34, radius2=0.02, depth=0.76,
            location=(12.25, fy, 4.65),
            rotation=(math.radians(180), 0, math.radians(90)),
        )
        fl = bpy.context.active_object
        fl.scale = (1.0, 0.16, 1.0)
        assign_mat(fl, flag_mats[(i + 1) % len(flag_mats)])
        set_flat_shading(fl)

    # Warm glowing dockside lanterns at front & rear water-side posts
    for ly in (-4.6, 4.6):
        if ly > 0:
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.14, depth=3.2, location=(8.35, ly, 2.32))
            wp = bpy.context.active_object
            assign_mat(wp, m_piling)
            set_flat_shading(wp)
        lz = 4.25 if ly < 0 else 4.02
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.26, depth=0.48, location=(8.35, ly, lz))
        lan = bpy.context.active_object
        assign_mat(lan, m_lantern)
        set_flat_shading(lan)

    export_glb("goal_dock.glb")


# ---------------------------------------------------------
# 7. Stylized Low-Poly Riverside Tree
# ---------------------------------------------------------
def build_tree():
    clear_scene()
    m_trunk = make_mat("TreeTrunk", (0.48, 0.30, 0.16), roughness=0.85)
    m_leaf1 = make_mat("TreeLeaf1", (0.20, 0.68, 0.28), roughness=0.65)
    m_leaf2 = make_mat("TreeLeaf2", (0.30, 0.78, 0.32), roughness=0.65)
    m_leaf3 = make_mat("TreeLeaf3", (0.42, 0.86, 0.34), roughness=0.62)

    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.28, depth=1.8, location=(0, 0, 0.9))
    trunk = bpy.context.active_object
    assign_mat(trunk, m_trunk)
    set_flat_shading(trunk)

    tiers = [
        (1.65, 2.2, 2.2, m_leaf1),
        (1.25, 1.9, 3.3, m_leaf2),
        (0.82, 1.6, 4.3, m_leaf3),
    ]
    for r, h, z, mat in tiers:
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=r, radius2=0.08, depth=h, location=(0, 0, z))
        c = bpy.context.active_object
        assign_mat(c, mat)
        set_flat_shading(c)

    export_glb("tree.glb")


# ---------------------------------------------------------
# 8. Stylized Low-Poly Riverside Rock
# ---------------------------------------------------------
def build_rock():
    clear_scene()
    m_rock = make_mat("RiverRock", (0.56, 0.58, 0.54), roughness=0.88)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=(0, 0, 0.5))
    rk = bpy.context.active_object
    rk.scale = (1.3, 1.0, 0.72)
    assign_mat(rk, m_rock)
    set_flat_shading(rk)
    export_glb("rock.glb")


if __name__ == "__main__":
    build_boat()
    build_trash_bottle()
    build_trash_can()
    build_trash_tire()
    build_rock_reef()
    build_sandbar()
    build_start_dock()
    build_goal_dock()
    build_tree()
    build_rock()
    print("All models built successfully.")
