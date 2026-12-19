# Blender models

Blender’s live connection was not open, so these files were built with the Blender command line:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-blender-models.py
```

## Scaled downloads

The original Sketchfab files stay beside the exports.

- `bacterial-cell-model-um.glb` — Wen cutaway. Nine parts, original colours. Cell body 2 μm. Centred.
- `gram-negative-bacilli-flagella-um.glb` — RCSI rod. Cell body 2 μm, measured without the flagella. Centred.
- `bacillus-thuringiensis-um.glb` — Sewing rod. Cell body 4 μm. Centred.

In these exports, 1 unit = 1 μm. The viewer multiplies by 10,000 so the scene stays in ångströms.

## Generated shapes

- Gallionella stalk: twisted ribbon 0.4 μm wide, 40 μm segment, with a small cell.
- Leptothrix sheath: hollow tube, outer diameter 1.35 μm, 40 μm segment.
- Cyanobacteria filament: 12 cells, 6 μm wide.
- Curved rod: about 2.5 μm long and 0.5 μm wide.
- Sporulating rod: 4.5 μm long, opened on one side so the endospore shows. The Sewing Bacillus file has no spore, so this shape was still needed.

## Chapter shapes

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-chapter-models.py
```

- Shewanella cell: curved rod about 2.5 μm, one polar tail drawn thicker than a real flagellum.
- Geobacter cell: rod about 1.6 μm, with thicker hairs standing in for nanowires.
- Gallionella cell: kidney shape about 1.2 μm long.
- Bacillus cell: rod about 4 μm, polar flagella drawn thicker than real filaments. Green and yellow after Sewing0228’s Sketchfab mesh (visual reference only).
- Sporosarcina cell: rod about 2.6 μm, with tails drawn thicker than real flagella.
- Calcite: a drawn rhombohedron, about 2 μm on the long side. Not a measured grain.

Protein surfaces are built separately:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build-pdb-surfaces.py
```

Each surface stays in ångströms, beside its `.cif` file. The voxel faces are flipped so the outside points out. If they face inward, the viewer hides the front and you see the far wall, which looks as if the protein is hollow.
