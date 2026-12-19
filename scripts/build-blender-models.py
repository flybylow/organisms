# Build micrometre GLBs for the organisms viewer.
# Run:
#   /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-blender-models.py

import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path("/Users/warddem/dev/organisms")
PREVIEW = Path("/tmp/organism-previews")
PREVIEW.mkdir(parents=True, exist_ok=True)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
        for item in list(block):
            block.remove(item)


def meshes():
    return [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]


def world_points(obj):
    return [obj.matrix_world @ vert.co for vert in obj.data.vertices]


def bounds(points):
    xs = [p.x for p in points]
    ys = [p.y for p in points]
    zs = [p.z for p in points]
    low = Vector((min(xs), min(ys), min(zs)))
    high = Vector((max(xs), max(ys), max(zs)))
    return low, high, high - low


def scene_points():
    points = []
    for obj in meshes():
        points.extend(world_points(obj))
    return points


def longest_side(obj):
    _, _, size = bounds(world_points(obj))
    return max(size.x, size.y, size.z)


def rcsi_body_length():
    points = scene_points()
    low, high, size = bounds(points)
    axes = [0, 1, 2]
    length_axis = max(axes, key=lambda i: size[i])
    cross = [i for i in axes if i != length_axis]
    width_axis = min(cross, key=lambda i: size[i])
    centre = (low[width_axis] + high[width_axis]) / 2
    # The capsule ends taper, so keep vertices that still sit out on the body width.
    thick = [
        p for p in points
        if abs(p[width_axis] - centre) > 0.22 * size[width_axis]
    ]
    if len(thick) < 20:
        raise RuntimeError("RCSI cell body was not found")
    values = [p[length_axis] for p in thick]
    return max(values) - min(values)


def apply_all():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes():
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def centre_scene():
    bpy.context.view_layer.update()
    low, high, _ = bounds(scene_points())
    centre = (low + high) / 2
    for obj in bpy.context.scene.objects:
        if obj.parent is None:
            obj.location -= centre
    bpy.context.view_layer.update()
    apply_all()
    low, high, _ = bounds(scene_points())
    centre = (low + high) / 2
    if centre.length > 0.001:
        raise RuntimeError(f"model is not centred: {tuple(centre)}")


def export_glb(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
    )


def render_preview(path, name):
    low, high, size = bounds(scene_points())
    centre = (low + high) / 2
    span = max(size.x, size.y, size.z, 0.2)
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = span * 1.25
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = (centre.x + span * 0.7, centre.y - span * 1.6, centre.z + span * 0.45)
    direction = centre - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    light_data = bpy.data.lights.new("sun", "SUN")
    light_data.energy = 3
    light = bpy.data.objects.new("sun", light_data)
    bpy.context.scene.collection.objects.link(light)
    light.rotation_euler = (math.radians(50), 0, math.radians(30))
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 520
    scene.render.filepath = str(PREVIEW / name)
    scene.render.film_transparent = False
    bpy.ops.render.render(write_still=True)
    print("preview", path)


def scale_import(src, dest, preview, body_length, target_um, body_name=None):
    clear()
    bpy.ops.import_scene.gltf(filepath=str(src))
    if body_name:
        body = bpy.data.objects.get(body_name)
        if body is None:
            raise RuntimeError(f"missing body mesh {body_name} in {src}")
        measured = longest_side(body)
    else:
        measured = body_length()
    if measured <= 0:
        raise RuntimeError(f"bad body length in {src}")
    factor = target_um / measured
    for obj in meshes():
        obj.scale *= factor
    apply_all()
    centre_scene()
    low, high, size = bounds(scene_points())
    print(
        f"scaled {src.name}: body {measured:.3f} -> {target_um:.3f} um, "
        f"mesh {size.x:.3f} x {size.y:.3f} x {size.z:.3f} um, parts {len(meshes())}"
    )
    export_glb(dest)
    render_preview(dest, preview)


def material(name, color, roughness=0.55):
    mat = bpy.data.materials.new(name)
    bsdf = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def link_mesh(name, verts, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_ribbon():
    # Twisted stalk, 0.4 um wide. 40 um is a short segment; real stalks can reach 400 um.
    length = 40.0
    width = 0.4
    thickness = 0.08
    turns = 6.0
    steps = 240
    verts = []
    faces = []
    for i in range(steps + 1):
        t = i / steps
        x = (t - 0.5) * length
        angle = t * turns * math.tau
        cy, sy = math.cos(angle), math.sin(angle)
        for sx, sy_off in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            local_y = sx * width / 2
            local_z = sy_off * thickness / 2
            verts.append((x, local_y * cy - local_z * sy, local_y * sy + local_z * cy))
    for i in range(steps):
        a = i * 4
        b = a + 4
        faces.extend([
            (a, a + 1, b + 1, b),
            (a + 1, a + 2, b + 2, b + 1),
            (a + 2, a + 3, b + 3, b + 2),
            (a + 3, a, b, b + 3),
        ])
    faces.append((0, 3, 2, 1))
    end = steps * 4
    faces.append((end, end + 1, end + 2, end + 3))
    link_mesh("stalk", verts, faces, material("rust", (0.55, 0.28, 0.12), 0.7))

    # Kidney-shaped cell at the growing end, about 0.7 x 2.0 um.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(-length / 2 - 0.7, 0.15, 0))
    cell = bpy.context.active_object
    cell.name = "cell"
    cell.scale = (1.0, 0.38, 0.32)
    # Bend into a bean by shifting one side. Simple ellipsoid is enough if named as a cell.
    cell.data.materials.append(material("cell", (0.72, 0.55, 0.42), 0.5))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def add_sheath():
    # Hollow tube, outer 1.35 um, inner 1.08 um. 40 um segment; real sheaths reach 2 mm.
    length = 40.0
    outer = 1.35 / 2
    inner = 1.08 / 2
    rings = 80
    sides = 28
    verts = []
    faces = []

    def ring(radius, y, z_off):
        start = len(verts)
        for i in range(sides):
            angle = i / sides * math.tau
            verts.append((
                math.cos(angle) * radius,
                y,
                z_off + math.sin(angle) * radius,
            ))
        return start

    centres = []
    for i in range(rings + 1):
        t = i / rings
        y = (t - 0.5) * length
        z_off = math.sin(t * math.pi) * 1.4
        centres.append((y, z_off))

    outer_ids = [ring(outer, y, z) for y, z in centres]
    inner_ids = [ring(inner, y, z) for y, z in centres]
    for i in range(rings):
        for s in range(sides):
            n = (s + 1) % sides
            a, b = outer_ids[i] + s, outer_ids[i] + n
            c, d = outer_ids[i + 1] + n, outer_ids[i + 1] + s
            faces.append((a, b, c, d))
            a, b = inner_ids[i] + s, inner_ids[i] + n
            c, d = inner_ids[i + 1] + n, inner_ids[i + 1] + s
            faces.append((a, d, c, b))
    for s in range(sides):
        n = (s + 1) % sides
        faces.append((outer_ids[0] + s, inner_ids[0] + s, inner_ids[0] + n, outer_ids[0] + n))
        faces.append((outer_ids[-1] + n, inner_ids[-1] + n, inner_ids[-1] + s, outer_ids[-1] + s))
    link_mesh("sheath", verts, faces, material("sheath-rust", (0.62, 0.34, 0.16), 0.68))


def add_filament():
    # Generic Oscillatoria-like filament. Width 6 um, cells shorter than wide.
    width = 6.0
    cell_len = 2.4
    count = 12
    mat = material("blue-green", (0.18, 0.48, 0.42), 0.48)
    for i in range(count):
        x = (i - (count - 1) / 2) * cell_len
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=width / 2, depth=cell_len * 0.92, location=(x, 0, 0))
        cell = bpy.context.active_object
        cell.name = f"cell-{i + 1}"
        cell.rotation_euler = (0, math.radians(90), 0)
        cell.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes():
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)


def add_curved_rod():
    # Slightly curved rod, 2.5 um long and 0.5 um wide.
    length = 2.5
    radius = 0.25
    bend = 0.35
    steps = 64
    sides = 32
    verts = []
    faces = []
    for i in range(steps + 1):
        t = i / steps
        x = (t - 0.5) * length
        y = math.sin(t * math.pi) * bend
        # local frame
        dx = length
        dy = math.cos(t * math.pi) * bend * math.pi
        tangent = Vector((dx, dy, 0)).normalized()
        normal = Vector((-tangent.y, tangent.x, 0)).normalized()
        binormal = Vector((0, 0, 1))
        # shrink ends into rounded caps
        cap = 1.0
        edge = min(t, 1 - t)
        if edge < 0.12:
            cap = math.sqrt(max(0.0, 1 - ((0.12 - edge) / 0.12) ** 2))
        for s in range(sides):
            angle = s / sides * math.tau
            offset = normal * math.cos(angle) * radius * cap + binormal * math.sin(angle) * radius * cap
            verts.append((x + offset.x, y + offset.y, offset.z))
    for i in range(steps):
        for s in range(sides):
            n = (s + 1) % sides
            a = i * sides + s
            b = i * sides + n
            c = (i + 1) * sides + n
            d = (i + 1) * sides + s
            faces.append((a, b, c, d))
    rod = link_mesh("rod", verts, faces, material("pale-rose", (0.62, 0.42, 0.40), 0.5))
    for poly in rod.data.polygons:
        poly.use_smooth = True


def add_sporulating_rod():
    # Rod 4.5 x 0.9 um with a terminal endospore about 1.4 x 0.75 um.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.45, location=(0, 0, 0))
    rod = bpy.context.active_object
    rod.name = "rod"
    rod.scale = (4.5 / 0.9, 1, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    rod.data.materials.append(material("rod-pale", (0.78, 0.74, 0.66), 0.55))
    for poly in rod.data.polygons:
        poly.use_smooth = True
    # Open one side so the endospore can be seen.
    bpy.ops.object.select_all(action="DESELECT")
    rod.select_set(True)
    bpy.context.view_layer.objects.active = rod
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.bisect(plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True, clear_outer=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1, location=(1.35, 0, 0.16))
    spore = bpy.context.active_object
    spore.name = "spore"
    spore.scale = (0.70, 0.38, 0.38)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    spore.data.materials.append(material("spore", (0.93, 0.88, 0.70), 0.32))
    for poly in spore.data.polygons:
        poly.use_smooth = True


def build_generated(builder, dest, preview):
    clear()
    builder()
    apply_all()
    centre_scene()
    low, high, size = bounds(scene_points())
    print(f"built {dest.name}: {size.x:.3f} x {size.y:.3f} x {size.z:.3f} um, parts {len(meshes())}")
    export_glb(dest)
    render_preview(dest, preview)


def main():
    scale_import(
        ROOT / "models/bacterial-cell-wen/bacterial-cell-model.glb",
        ROOT / "models/bacterial-cell-wen/bacterial-cell-model-um.glb",
        "wen-um.png",
        None,
        2.0,
        "Object_2",
    )
    scale_import(
        ROOT / "models/gram-negative-bacilli-rcsi/gram-negative-bacilli-flagella.glb",
        ROOT / "models/gram-negative-bacilli-rcsi/gram-negative-bacilli-flagella-um.glb",
        "rcsi-um.png",
        rcsi_body_length,
        2.0,
    )
    scale_import(
        ROOT / "models/bacillus-thuringiensis/bacillus-thuringiensis.glb",
        ROOT / "models/bacillus-thuringiensis/bacillus-thuringiensis-um.glb",
        "bt-um.png",
        None,
        4.0,
        "Object_2",
    )
    build_generated(add_ribbon, ROOT / "models/gallionella-stalk/gallionella-stalk.glb", "gallionella.png")
    build_generated(add_sheath, ROOT / "models/leptothrix-sheath/leptothrix-sheath.glb", "leptothrix.png")
    build_generated(add_filament, ROOT / "models/cyanobacteria-filament/cyanobacteria-filament.glb", "cyanobacteria.png")
    build_generated(add_curved_rod, ROOT / "models/curved-rod/curved-rod.glb", "curved-rod.png")
    build_generated(add_sporulating_rod, ROOT / "models/sporulating-rod/sporulating-rod.glb", "sporulating-rod.png")


if __name__ == "__main__":
    main()
