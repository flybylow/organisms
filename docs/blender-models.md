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
