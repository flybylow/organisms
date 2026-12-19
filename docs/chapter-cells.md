# Chapter whole cells

All five chapter **whole-cell** steps use meshes generated in this repo (`scripts/build-chapter-models.py`). They are not downloads.

| Chapter | File | About |
| --- | --- | --- |
| Shewanella | `models/shewanella-cell/shewanella-cell.glb` | Curved rod ~2.5 μm, one thick polar tail |
| Geobacter | `models/geobacter-cell/geobacter-cell.glb` | Rod ~1.6 μm, thick nanowire hairs |
| Gallionella | `models/gallionella-cell/gallionella-cell.glb` | Kidney cell ~1.2 μm, short rust stalk segment |
| Bacillus | `models/bacillus-cell/bacillus-cell.glb` | Rod ~4 μm, polar flagella; colours after Sewing0228’s Sketchfab mesh (reference only) |
| Sporosarcina | `models/sporosarcina-cell/sporosarcina-cell.glb` | Rod ~2.6 μm, thick tails |

Scale in the files: **1 unit = 1 μm**, centred on the origin.

## Ownership and 3D printing

These cell shapes are made for the Wild Cultures organism viewer. You can change them in Blender, export STLs, and print them without a third-party mesh licence on the **cell** geometry.

Part steps still use PDB/NIH surfaces and their own credits. The sporulating rod and calcite crystal are also generated here. Models under **Also in the viewer** (Wen, RCSI, E. coli teaching mesh, and so on) stay on their original licences.

Rebuild all chapter cells:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-chapter-models.py
```