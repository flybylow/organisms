# Build the missing chapter shapes for the organisms viewer.
# Run:
#   /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-chapter-models.py

import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path("/Users/warddem/dev/organisms")


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
        for item in list(block):
            block.remove(item)


def meshes():
    return [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]


def material(name, color, roughness=0.55):
    mat = bpy.data.materials.new(name)
    bsdf = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Alpha"].default_value = 1
    mat.blend_method = "OPAQUE"
    mat.use_backface_culling = True
    return mat


def smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def close_mesh(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def rod(name, length, radius, bend, mat, location=(0, 0, 0)):
    steps = 48
    sides = 24
    verts = []
    faces = []
    for i in range(steps + 1):
        t = i / steps
        x = (t - 0.5) * length
        y = math.sin(t * math.pi) * bend
        tangent = Vector((length, math.cos(t * math.pi) * bend * math.pi, 0)).normalized()
        normal = Vector((-tangent.y, tangent.x, 0)).normalized()
        binormal = Vector((0, 0, 1))
        edge = min(t, 1 - t)
        cap = 1.0
        if edge < 0.14:
            cap = math.sqrt(max(0.0, 1 - ((0.14 - edge) / 0.14) ** 2))
        for s in range(sides):
            angle = s / sides * math.tau
            offset = normal * math.cos(angle) * radius * cap + binormal * math.sin(angle) * radius * cap
            verts.append((location[0] + x + offset.x, location[1] + y + offset.y, location[2] + offset.z))
    for i in range(steps):
        for s in range(sides):
            n = (s + 1) % sides
            a = i * sides + s
            b = i * sides + n
            c = (i + 1) * sides + n
            d = (i + 1) * sides + s
            faces.append((a, b, c, d))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    close_mesh(obj)
    smooth(obj)
    return obj


def flagellum(name, start, direction, length, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    curve.use_fill_caps = True
    spline = curve.splines.new("POLY")
    steps = 36
    spline.points.add(steps)
    direction = Vector(direction).normalized()
    side = direction.cross(Vector((0, 0, 1)))
    if side.length < 0.1:
        side = direction.cross(Vector((0, 1, 0)))
    side.normalize()
    up = direction.cross(side).normalized()
    for i in range(steps + 1):
        t = i / steps
        wobble = math.sin(t * math.tau * 2.2) * 0.18
        point = Vector(start) + direction * (t * length) + side * wobble + up * math.cos(t * math.tau * 2.2) * 0.12
        spline.points[i].co = (point.x, point.y, point.z, 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    converted = bpy.context.active_object
    converted.name = name
    close_mesh(converted)
    smooth(converted)
    return converted


def centre_and_export(dest):
    bpy.context.view_layer.update()
    points = []
    for obj in meshes():
        points.extend(obj.matrix_world @ vert.co for vert in obj.data.vertices)
    xs = [p.x for p in points]
    ys = [p.y for p in points]
    zs = [p.z for p in points]
    centre = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2))
    for obj in bpy.context.scene.objects:
        if obj.parent is None:
            obj.location -= centre
    bpy.context.view_layer.update()
    dest.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format="GLB", export_apply=True)
    print(
        f"built {dest.name}: "
        f"{max(xs) - min(xs):.2f} x {max(ys) - min(ys):.2f} x {max(zs) - min(zs):.2f} um"
    )


def build_shewanella():
    clear()
    body = material("shewanella", (0.62, 0.42, 0.40), 0.5)
    tail = material("tail", (0.72, 0.64, 0.56), 0.5)
    rod("rod", 2.5, 0.32, 0.28, body)
    # The real filament is about 20 nm wide. It is drawn thicker so it can be seen on the cell.
    flagellum("flagellum", (-1.25, 0.0, 0.0), (-1, 0.05, 0), 3.2, 0.045, tail)
    centre_and_export(ROOT / "models/shewanella-cell/shewanella-cell.glb")


def build_geobacter():
    clear()
    body = material("geobacter", (0.62, 0.42, 0.40), 0.5)
    wire = material("wire", (0.55, 0.28, 0.26), 0.48)
    rod("rod", 1.6, 0.25, 0.08, body)
    # Real nanowires are a few nanometres wide. These hairs are drawn thicker so they read on the cell.
    for i, angle in enumerate((-0.7, -0.25, 0.2, 0.65)):
        flagellum(
            f"wire-{i + 1}",
            (0.1 * i - 0.2, 0.22, 0.0),
            (math.cos(angle), math.sin(angle), 0.15 * (i - 1.5)),
            1.8,
            0.03,
            wire,
        )
    centre_and_export(ROOT / "models/geobacter-cell/geobacter-cell.glb")


def build_gallionella():
    clear()
    mat = material("bean", (0.74, 0.68, 0.58), 0.52)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    cell = bpy.context.active_object
    cell.name = "bean"
    cell.scale = (0.60, 0.25, 0.22)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # Pinch one side so the cell reads as a kidney, about 1.2 x 0.5 um.
    for vert in cell.data.vertices:
        if vert.co.y > 0:
            vert.co.y *= 0.55
            vert.co.x *= 0.92
    cell.data.materials.append(mat)
    close_mesh(cell)
    smooth(cell)
    rust = material("rust", (0.55, 0.28, 0.12), 0.68)
    # Short stalk segment on the overview; the next step shows a longer piece at true width.
    flagellum("stalk", (0.48, 0.0, 0.0), (1, 0.06, 0.08), 2.6, 0.05, rust)
    centre_and_export(ROOT / "models/gallionella-cell/gallionella-cell.glb")


def build_bacillus():
    clear()
    # Drawn for Bacillus subtilis. Shape and colours echo Sewing0228’s CC BY B. thuringiensis mesh, not a copy.
    body = material("bacillus-body", (0.42, 0.60, 0.36), 0.52)
    tail = material("bacillus-tail", (0.74, 0.70, 0.34), 0.5)
    rod("rod", 4.0, 0.42, 0.02, body)
    # Real flagella are about 20 nm wide; these are drawn thicker so they read on the cell.
    for i, z in enumerate((-0.14, -0.05, 0.05, 0.14)):
        flagellum(
            f"flagellum-{i + 1}",
            (-2.0, 0.0, z),
            (-1, 0.10 * (i - 1.5), z * 0.8),
            2.4,
            0.038,
            tail,
        )
    centre_and_export(ROOT / "models/bacillus-cell/bacillus-cell.glb")


def build_sporosarcina():
    clear()
    body = material("sporosarcina", (0.78, 0.74, 0.66), 0.55)
    tail = material("tail", (0.72, 0.68, 0.60), 0.5)
    rod("rod", 2.6, 0.34, 0.04, body)
    for i, z in enumerate((-0.12, 0.0, 0.12)):
        flagellum(f"flagellum-{i + 1}", (-1.3, 0.0, z), (-1, 0.08 * (i - 1), z), 2.6, 0.04, tail)
    centre_and_export(ROOT / "models/sporosarcina-cell/sporosarcina-cell.glb")


def build_calcite():
    clear()
    mat = material("calcite", (0.86, 0.84, 0.78), 0.38)
    # A drawn rhombohedron, about 2 um on the long side. Not a measured grain.
    # Calcite cleavage faces meet near 102 degrees, so the cube is skewed.
    skew = math.tan(math.radians(12))
    verts = []
    for z in (-0.7, 0.7):
        for y in (-0.62, 0.62):
            for x in (-0.85, 0.85):
                verts.append((x + y * skew + z * skew * 0.4, y + z * skew, z))
    faces = [
        (0, 2, 3, 1),
        (4, 5, 7, 6),
        (0, 1, 5, 4),
        (2, 6, 7, 3),
        (0, 4, 6, 2),
        (1, 3, 7, 5),
    ]
    mesh = bpy.data.meshes.new("calcite")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    crystal = bpy.data.objects.new("calcite", mesh)
    bpy.context.scene.collection.objects.link(crystal)
    crystal.data.materials.append(mat)
    close_mesh(crystal)
    centre_and_export(ROOT / "models/calcite/calcite.glb")


def main():
    build_shewanella()
    build_geobacter()
    build_gallionella()
    build_bacillus()
    build_sporosarcina()
    build_calcite()


if __name__ == "__main__":
    main()
