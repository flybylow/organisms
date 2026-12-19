# Model list

Files live in `models/`, one folder per model, with `CREDIT.txt` beside the file.

## In the viewer

- Cytochrome c-553, *Sporosarcina pasteurii*, NIH 3D 10494, CC BY 4.0
- Cytochrome c7, *Geobacter sulfurreducens*, NIH 3D 20160, CC BY 4.0
- E. coli teaching mesh, NIH 3D 17609, Public Domain
- Flagellar motor-hook, *Salmonella*, NIH 3D 16386, CC BY 4.0
- Flagellar cap-filament, *Salmonella*, NIH 3D 23219, CC BY 4.0
- Gram-negative bacilli with flagella, RCSI, Sketchfab, CC BY 4.0. Centred GLB, cell body 2 μm.
- *Bacillus thuringiensis* rod with flagella, Sewing0228, Sketchfab, CC BY 4.0. Centred GLB, cell body 4 μm. No endospore or crystal in the file.
- Gallionella twisted stalk, generated, 0.4 μm wide, 40 μm segment.
- Leptothrix hollow sheath, generated, 1.35 μm outer diameter, 40 μm segment.
- Curved rod for Geobacter and Shewanella, generated, about 2.5 μm long.
- Sporulating rod, generated, 4.5 μm long, with one endospore.
- Bacterial cell cutaway, Wen, Sketchfab, CC BY 4.0. Centred GLB, cell body 2 μm. Parts keep their own colours. Study illustration, kept at the end.
- Cyanobacteria filament, generated, 6 μm wide. Study shape, kept at the end.

## Downloaded, not yet a viewer mesh

These are PDB coordinate files. The viewer still needs a surface mesh.

- OmcS nanowire, PDB 6EF8, `models/omcs-nanowire/6EF8.cif`
- OmcZ nanowire, PDB 7LQ5, `models/omcz-nanowire/7LQ5.cif`
- MtrCAB conduit, PDB 6R2Q, `models/mtrcab-conduit/6R2Q.cif`
- FlaB filament, PDB 9OXK, `models/flab-filament/9OXK.cif`

## Not downloadable from the source

- Bacterial cell with DNA and flagellum, Sketchfab, Module Studio's, CC BY 4.0. The page still shows a download button, but the download did not work.
  https://sketchfab.com/3d-models/bacterial-cell-bacterium-19618642dad34d0b82219c162aa522e8
- Bacterial flagellar motor assembly, NIH 3D 21125, CC BY 4.0. Left out because the current GLB is 1.13 GB.
  https://3d.nih.gov/entries/21125
- Gram-negative curved rod with flagella, Sketchfab, RCSI. Not marked downloadable.
  https://sketchfab.com/3d-models/gram-negative-curved-rod-with-flagella-bfb303fceccf4dada6f117ecca814efe
- Cyanobacterium, Sketchfab. Not marked downloadable.
  https://sketchfab.com/3d-models/cyanobacterium-blue-green-bacteria-68206cc3bf21409fb6a36206e8f45cf2
- Pseudomonas biofilm surface, Sketchfab. Not marked downloadable.
  https://sketchfab.com/3d-models/microughs-pseudomonasaeruginosa-klf-dmo-bf514bd157d944cabc4b197a7c01767f
- RCSI bacteria collection, Sketchfab. A collection, and the checked models are not downloadable.
  https://sketchfab.com/RCSI/collections/bacteria-05e986fdb2594cfe9950fcee6bb726ae

## Left out because of the licence

- Bacillus subtilis with flagella, Printables, DIATEH. The download README says CULTS PU, private use. That licence does not allow sharing, modifying, or redistributing the digital file, or publicly sharing the 3D model. The file stays out of the repo and the viewer.
  https://www.printables.com/model/1946985-bacillus-subtilis-bacteria-3d-model-hay-bacillus-w
- Bacillus thuringiensis with endospores and Cry crystals, Printables, DIATEH. Same CULTS PU private-use licence. The file stays out of the repo and the viewer.
  https://www.printables.com/model/1946356-bacillus-thuringiensis-bacteria-3d-model-bt-bacter

## Alternatives worth considering

NIH files can be downloaded without a login.

- Gram-negative cell wall, NIH 3D 10751, public domain, GLB about 3.3 MB. https://3d.nih.gov/entries/10751
- Gram-positive cell wall, NIH 3D 10752, public domain, GLB about 2.0 MB. https://3d.nih.gov/entries/10752
- Coccus, *Staphylococcus aureus*, NIH 3D 17981, CC BY, GLB about 2.1 MB. https://3d.nih.gov/entries/17981
- Mycobacterium tuberculosis cartoon, NIH 3D 4, public domain, GLB about 35 MB. Inner parts are not to scale. https://3d.nih.gov/entries/4

## Generated shapes

These were made in Blender because no publishable mesh was available. Rebuild them with `scripts/build-blender-models.py`.

- Gallionella twisted stalk, 0.4 μm wide. The viewer file is a 40 μm segment. Real stalks can reach about 400 μm.
- Leptothrix hollow sheath, 1.35 μm outer diameter. The viewer file is a 40 μm segment. Real sheaths can reach about 2 mm.
- Cyanobacteria filament, 6 μm wide.
- Curved rod, about 2.5 μm long.
- Sporulating rod, because the Sewing Bacillus file has no endospore.
