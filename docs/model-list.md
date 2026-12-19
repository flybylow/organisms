# Model list

Files live in `models/`, one folder per model, with `CREDIT.txt` beside the file.
The viewer order is in `src/chapters.json`. Each of the five chapters opens on the whole cell, then the parts. Models that do not belong to those chapters stay at the end.

## Chapters

### Shewanella oneidensis MR-1

- Whole cell, generated, about 2.5 μm. The tail is drawn thicker than a real flagellum.
- MtrCAB conduit, PDB 6R2Q, *Shewanella baltica*, close species proxy. Surface mesh.
- OmcA, PDB 4LMH, chain A. Surface mesh.
- FlaB tail, PDB 9OXK. Surface mesh.
- Flagellar motor-hook, *Salmonella*, NIH 3D 16386, CC BY 4.0. Close species proxy.

### Geobacter sulfurreducens

- Whole cell, generated, about 1.6 μm. Nanowire hairs are drawn thicker than real wires.
- OmcS nanowire, PDB 6EF8. Surface mesh.
- OmcZ nanowire, PDB 7LQ5. Surface mesh.
- OmcE, PDB 7TFS. The deposited file is one chain. Surface mesh.
- Cytochrome c7, NIH 3D 20160, CC BY 4.0.

### Gallionella ferruginea

- Whole cell, generated kidney shape, about 1.2 μm.
- Rust stalk, generated, 0.4 μm wide, 40 μm segment.
- NFeoB, PDB 3W5I, *Gallionella capsiferriformans*, chain A, close species proxy. Surface mesh.

### Bacillus subtilis

- Whole cell, generated rod about 4 μm. Drawn for *Bacillus subtilis*; green and yellow after Sewing0228’s CC BY *B. thuringiensis* mesh on Sketchfab (reference only, not the file in the viewer).
- TasA fibre, PDB 8AUR. Surface mesh.
- BslA, PDB 4BHU, chain A. Surface mesh.
- Sporulating rod, generated, 4.5 μm, with one endospore.

### Sporosarcina pasteurii

- Whole cell, generated, about 2.6 μm. Tails are drawn thicker than real flagella.
- Urease, PDB 4UBP. Surface mesh.
- Cytochrome c-553, NIH 3D 10494, CC BY 4.0.
- Calcite, generated rhombohedron, about 2 μm. The size is a drawing choice, not a measured grain.

## Also in the viewer

- E. coli teaching mesh, NIH 3D 17609, Public Domain
- Gram-negative bacilli with flagella, RCSI, Sketchfab, CC BY 4.0. Centred GLB, cell body 2 μm.
- Flagellar cap-filament, *Salmonella*, NIH 3D 23219, CC BY 4.0
- Leptothrix hollow sheath, generated, 1.35 μm outer diameter, 40 μm segment.
- Curved rod for Geobacter and Shewanella, generated, about 2.5 μm long.
- Bacterial cell cutaway, Wen, Sketchfab, CC BY 4.0. Centred GLB, cell body 2 μm. Study illustration.
- Cyanobacteria filament, generated, 6 μm wide. Study shape.

## Coordinate files

Each surface mesh was built from the PDB mmCIF with `scripts/build-pdb-surfaces.py`. The coordinate file stays beside the GLB.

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

## Generated shapes

Rebuild the older shapes with `scripts/build-blender-models.py`.
Rebuild the chapter cells and the calcite crystal with `scripts/build-chapter-models.py`.

- Gallionella twisted stalk, 0.4 μm wide. The viewer file is a 40 μm segment.
- Leptothrix hollow sheath, 1.35 μm outer diameter. The viewer file is a 40 μm segment.
- Cyanobacteria filament, 6 μm wide.
- Curved rod, about 2.5 μm long.
- Sporulating rod, because the Sewing Bacillus file has no spore.
- Shewanella, Geobacter, Gallionella, and Sporosarcina whole cells.
- Calcite rhombohedron, about 2 μm on the long side.
