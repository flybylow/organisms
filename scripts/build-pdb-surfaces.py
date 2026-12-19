# Build clay-like molecular surfaces from PDB mmCIF files.
# Run:
#   /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-pdb-surfaces.py

from pathlib import Path

import bpy
import numpy as np

ROOT = Path("/Users/warddem/dev/organisms")
SKIP_COMP = {
    "HOH", "WAT", "DOD", "GOL", "EDO", "PEG", "PG4", "SO4", "PO4", "CL", "NA",
    "DMS", "ACT", "ACY", "FMT", "TRS", "EPE", "MES", "CIT", "ACE", "NH4", "CD",
}
# Crystal copies are left out. Complexes and filaments keep every chain in the file.
JOBS = [
    {"cif": "models/mtrcab-conduit/6R2Q.cif", "glb": "models/mtrcab-conduit/6R2Q-surface.glb", "chains": None},
    {"cif": "models/omca/4LMH.cif", "glb": "models/omca/4LMH-surface.glb", "chains": {"A"}},
    {"cif": "models/flab-filament/9OXK.cif", "glb": "models/flab-filament/9OXK-surface.glb", "chains": None},
    {"cif": "models/omcs-nanowire/6EF8.cif", "glb": "models/omcs-nanowire/6EF8-surface.glb", "chains": None},
    {"cif": "models/omcz-nanowire/7LQ5.cif", "glb": "models/omcz-nanowire/7LQ5-surface.glb", "chains": None},
    {"cif": "models/omce-nanowire/7TFS.cif", "glb": "models/omce-nanowire/7TFS-surface.glb", "chains": None},
    {"cif": "models/nfeob/3W5I.cif", "glb": "models/nfeob/3W5I-surface.glb", "chains": {"A"}},
    {"cif": "models/tasa-fibre/8AUR.cif", "glb": "models/tasa-fibre/8AUR-surface.glb", "chains": None},
    {"cif": "models/bsla/4BHU.cif", "glb": "models/bsla/4BHU-surface.glb", "chains": {"A"}},
    {"cif": "models/urease/4UBP.cif", "glb": "models/urease/4UBP-surface.glb", "chains": None},
]

# Classic marching-cubes corner and edge layout.
CORNER = np.array([
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
], dtype=np.int32)
EDGE_CORNERS = [
    (0, 1), (1, 2), (2, 3), (3, 0),
    (4, 5), (5, 6), (6, 7), (7, 4),
    (0, 4), (1, 5), (2, 6), (3, 7),
]


def read_atoms(path, chains):
    lines = path.read_text(errors="ignore").splitlines()
    cols = []
    rows = []
    i = 0
    while i < len(lines):
        if lines[i].startswith("_atom_site."):
            cols = []
            while i < len(lines) and lines[i].startswith("_atom_site."):
                cols.append(lines[i].split(".", 1)[1].strip())
                i += 1
            while i < len(lines) and lines[i] and not lines[i].startswith(("#", "loop_", "_")):
                rows.append(lines[i])
                i += 1
            break
        i += 1
    index = {name: n for n, name in enumerate(cols)}
    points = []
    for row in rows:
        parts = row.split()
        if len(parts) < len(cols):
            continue
        if parts[index["pdbx_PDB_model_num"]] != "1":
            continue
        if parts[index["type_symbol"]] in {"H", "D"}:
            continue
        comp = parts[index["label_comp_id"]]
        if comp in SKIP_COMP:
            continue
        chain = parts[index["auth_asym_id"]]
        if chains is not None and chain not in chains:
            continue
        alt = parts[index["label_alt_id"]]
        if alt not in {".", "?", "A"}:
            continue
        points.append((
            float(parts[index["Cartn_x"]]),
            float(parts[index["Cartn_y"]]),
            float(parts[index["Cartn_z"]]),
        ))
    if len(points) < 20:
        raise RuntimeError(f"too few atoms in {path}")
    return np.asarray(points, dtype=np.float32)


def distance_field(points, spacing, radius, pad):
    low = points.min(axis=0) - pad
    high = points.max(axis=0) + pad
    shape = np.ceil((high - low) / spacing).astype(int) + 1
    field = np.full(shape, pad, dtype=np.float32)
    bins = {}
    bin_size = max(radius + spacing, 4.0)
    keys = np.floor((points - low) / bin_size).astype(int)
    for point, key in zip(points, keys):
        bins.setdefault((int(key[0]), int(key[1]), int(key[2])), []).append(point)
    reach = int(np.ceil((radius + spacing) / bin_size))
    xs = low[0] + np.arange(shape[0]) * spacing
    ys = low[1] + np.arange(shape[1]) * spacing
    zs = low[2] + np.arange(shape[2]) * spacing
    for key, local in bins.items():
        local = np.asarray(local, dtype=np.float32)
        x0 = max(0, int((local[:, 0].min() - radius - low[0]) / spacing) - 1)
        x1 = min(shape[0], int((local[:, 0].max() + radius - low[0]) / spacing) + 2)
        y0 = max(0, int((local[:, 1].min() - radius - low[1]) / spacing) - 1)
        y1 = min(shape[1], int((local[:, 1].max() + radius - low[1]) / spacing) + 2)
        z0 = max(0, int((local[:, 2].min() - radius - low[2]) / spacing) - 1)
        z1 = min(shape[2], int((local[:, 2].max() + radius - low[2]) / spacing) + 2)
        gx, gy, gz = np.meshgrid(xs[x0:x1], ys[y0:y1], zs[z0:z1], indexing="ij")
        grid = np.stack((gx, gy, gz), axis=-1)
        delta = grid[..., None, :] - local[None, None, None, :, :]
        dist = np.sqrt(np.sum(delta * delta, axis=-1)).min(axis=-1) - radius
        field[x0:x1, y0:y1, z0:z1] = np.minimum(field[x0:x1, y0:y1, z0:z1], dist)
    # Soften the atom bumps into a clay surface, about 6 Å.
    field = blur(field)
    return field, low, spacing


def blur(field):
    kernel = np.array([0.25, 0.5, 0.25], dtype=np.float32)
    out = field
    for axis in range(3):
        out = np.apply_along_axis(lambda row: np.convolve(row, kernel, mode="same"), axis, out)
    return out


def voxel_surface(field, origin, spacing):
    inside = field < 0
    verts = []
    faces = []
    index = {}

    def vid(point):
        key = (round(float(point[0]), 4), round(float(point[1]), 4), round(float(point[2]), 4))
        found = index.get(key)
        if found is None:
            found = len(verts)
            index[key] = found
            verts.append((float(point[0]), float(point[1]), float(point[2])))
        return found

    nx, ny, nz = field.shape
    checks = [
        ((-1, 0, 0), [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)]),
        ((1, 0, 0), [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)]),
        ((0, -1, 0), [(0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)]),
        ((0, 1, 0), [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)]),
        ((0, 0, -1), [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]),
        ((0, 0, 1), [(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)]),
    ]
    for i in range(nx):
        for j in range(ny):
            for k in range(nz):
                if not inside[i, j, k]:
                    continue
                base = origin + np.array([i, j, k], dtype=np.float32) * spacing
                for (dx, dy, dz), corners in checks:
                    ii, jj, kk = i + dx, j + dy, k + dz
                    outside = (
                        ii < 0 or jj < 0 or kk < 0 or ii >= nx or jj >= ny or kk >= nz
                        or not bool(inside[ii, jj, kk])
                    )
                    if not outside:
                        continue
                    faces.append([
                        vid(base + np.array(corner, dtype=np.float32) * spacing)
                        for corner in corners
                    ])
    return verts, faces


def marching_cubes(field, origin, spacing, isolevel=0.0):
    # Compact marching tetrahedra, stable enough for a closed molecular blob.
    nx, ny, nz = field.shape
    verts = []
    faces = []
    index = {}

    def vid(point):
        key = (round(float(point[0]), 4), round(float(point[1]), 4), round(float(point[2]), 4))
        found = index.get(key)
        if found is None:
            found = len(verts)
            index[key] = found
            verts.append(point)
        return found

    def interp(p1, p2, v1, v2):
        if abs(v1 - v2) < 1e-6:
            t = 0.5
        else:
            t = (isolevel - v1) / (v2 - v1)
        t = min(1.0, max(0.0, t))
        return p1 + (p2 - p1) * t

    tetra = (
        (0, 5, 1, 6),
        (0, 1, 2, 6),
        (0, 2, 3, 6),
        (0, 3, 7, 6),
        (0, 7, 4, 6),
        (0, 4, 5, 6),
    )
    for i in range(nx - 1):
        for j in range(ny - 1):
            for k in range(nz - 1):
                values = []
                corners = []
                for dx, dy, dz in CORNER:
                    corners.append(origin + np.array([i + dx, j + dy, k + dz], dtype=np.float32) * spacing)
                    values.append(float(field[i + dx, j + dy, k + dz]))
                if min(values) > isolevel or max(values) < isolevel:
                    continue
                for a, b, c, d in tetra:
                    polygon(verts_ids := [], corners, values, (a, b, c, d), interp, vid, faces)
    return verts, faces


def polygon(unused, corners, values, tet, interp, vid, faces):
    inside = [n for n in tet if values[n] < 0]
    outside = [n for n in tet if values[n] >= 0]
    if not inside or not outside:
        return
    if len(inside) == 1 or len(outside) == 1:
        tip = inside[0] if len(inside) == 1 else outside[0]
        base = outside if len(inside) == 1 else inside
        tri = [vid(interp(corners[tip], corners[n], values[tip], values[n])) for n in base]
        if len(inside) == 1:
            faces.append(tri)
        else:
            faces.append(tri[::-1])
        return
    a, b = inside
    c, d = outside
    quad = [
        vid(interp(corners[a], corners[c], values[a], values[c])),
        vid(interp(corners[a], corners[d], values[a], values[d])),
        vid(interp(corners[b], corners[d], values[b], values[d])),
        vid(interp(corners[b], corners[c], values[b], values[c])),
    ]
    faces.append([quad[0], quad[1], quad[2]])
    faces.append([quad[0], quad[2], quad[3]])


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials):
        for item in list(block):
            block.remove(item)


def export_surface(points, dest):
    spacing = 0.9 if len(points) < 8000 else 1.2 if len(points) < 20000 else 1.6
    radius = 2.3
    field, origin, spacing = distance_field(points, spacing, radius, pad=8.0)
    print(f"  grid {tuple(int(n) for n in field.shape)} spacing {spacing:.2f} Å atoms {len(points)}")
    verts, faces = voxel_surface(field, origin, spacing)
    if len(faces) < 100:
        raise RuntimeError(f"surface failed for {dest}")
    clear()
    mesh = bpy.data.meshes.new(dest.stem)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(dest.stem, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    # The voxel faces came out inside-out. Flip them so the outside is the side the viewer draws.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.flip_normals()
    bpy.ops.object.mode_set(mode="OBJECT")
    smooth = obj.modifiers.new("smooth", "SMOOTH")
    smooth.factor = 0.55
    smooth.iterations = 10
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    if len(obj.data.polygons) > 70000:
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.ratio = 70000 / len(obj.data.polygons)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # Centre the surface. Coordinates stay in ångströms.
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    obj.location = (0, 0, 0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    dest.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format="GLB", export_apply=True)
    xs = [v.co.x for v in obj.data.vertices]
    ys = [v.co.y for v in obj.data.vertices]
    zs = [v.co.z for v in obj.data.vertices]
    print(
        f"  wrote {dest.name}: {len(obj.data.polygons)} faces, "
        f"{max(xs)-min(xs):.1f} x {max(ys)-min(ys):.1f} x {max(zs)-min(zs):.1f} Å"
    )


def main():
    for job in JOBS:
        cif = ROOT / job["cif"]
        dest = ROOT / job["glb"]
        print("surface", cif.name)
        points = read_atoms(cif, job["chains"])
        export_surface(points, dest)


if __name__ == "__main__":
    main()
