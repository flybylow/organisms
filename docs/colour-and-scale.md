# Colour and scale

The NIH meshes in `models/` are uncoloured grey surfaces. The viewer paints them. Scientific pictures often use invented colours for chains, charge, or hydrophobicity. Those colours are labels, not a photograph.

## What can match real life

- Cytochrome c-553 and cytochrome c7 are heme proteins. In solution, cytochrome is red: dark brownish-red when oxidised, brighter pink-red when reduced. The viewer uses a heme red for both protein surfaces. A single molecule is far too small to see with the eye.
- *Sporosarcina pasteurii* colonies are creamy white to pale cream. That is the colony, and the first two models show a protein rather than the cell.
- *Geobacter sulfurreducens* colonies look pinkish-red because the cells carry large amounts of these cytochromes.
- Living *E. coli* cells are nearly colourless. Colonies on ordinary agar look grayish-white to cream. Pink on MacConkey agar and the green sheen on EMB agar come from the medium.
- The flagellar motor and filament are protein assemblies without a strong colour of their own. The viewer shows them pale.
- Other heme proteins in the chapters use the same heme red: OmcA, MtrCAB, OmcS, OmcZ, and OmcE. Proteins without a strong colour of their own stay pale: FlaB, the Salmonella motor and filament, NFeoB, TasA, BslA, and urease.
- Gallionella and Leptothrix keep the rust of the iron oxide. The Gallionella cell itself is pale. Cyanobacteria stay blue-green. Calcite is pale.
- The Bacillus whole-cell model is procedural. It uses green and yellow after Sewing0228’s Sketchfab mesh, and the note says a living cell is closer to colourless.

## Scale

- The protein surfaces, including the flagellar motor and filament, are in ångströms. 1 unit = 1 Å = 0.1 nm.
- In the hair view the real 3D model stays in the middle of the hair, with its label beside it. The label follows the centre of the model, so turning the model does not make the label jump. The model, the label, and the hair scale together when zooming. A small dot marks the spot only while the model is too small to see.
- The scale bar stays visible in the hair view, including when the object fills the screen.
- The E. coli file is a teaching mesh. Its own units are not a cell size. The viewer scales the long side to a typical 2 μm. Real cells are often about 1–2 μm long, and this mesh is wider than a real cell.
- The Wen cutaway, the RCSI rod, and the Bacillus thuringiensis rod were not in micrometres. The centred exports `*-um.glb` use 1 unit = 1 μm. The cell body was scaled, not the flagella: 2 μm for the two rods, and 4 μm for Bacillus thuringiensis. Those files keep their own colours. The cutaway needs that so the opened wall stays readable.
- The generated stalk, sheath, filament, curved rod, and sporulating rod are also in micrometres. Gallionella and Leptothrix are short segments at the real width. The full stalk or sheath would be much longer.
- The chapter whole cells are in micrometres: Shewanella about 2.5 μm, Geobacter about 1.6 μm, Gallionella about 1.2 μm, Sporosarcina about 2.6 μm. Flagella and nanowire hairs on those drawings are thicker than the real filaments, and the notes say so.
- On a chapter whole cell, labels mark where the following parts sit. The molecular parts are not placed on the cell: at true scale they are nanometres wide and would not be visible. A label can be clicked to open that part.
- New protein surfaces are built from PDB coordinates and stay in ångströms. The short scale line on the card gives the long side, and on a part it also says how many times closer or wider that is than the chapter cell.
- The hair comparison uses a 70 μm head-hair width. Beside the scale bar, a small cream ring and the link “Compare width” open that view. In the hair view the same control says “Back”.
- In hair view, the outer hair circle is cream and carries the label “hair diameter” on its right side. The label scales with zoom and hides once that edge leaves the view.
- Inner rings are gray dots, from 20 μm down to 2 nm, so zooming stays visible after the hair leaves the view. Once the object fills the view, those dots fade out. Zooming back out brings them back.
- On a desktop, opening hair view starts a zoom from the hair diameter in toward the object, until the object is large enough to see. The zoom speeds up toward the end. Scroll, drag, or the zoom buttons stop that zoom.
- Measuring that close distance moves the camera while it searches. The hair framing is restored afterwards, so the view stays on the hair until the zoom begins.
