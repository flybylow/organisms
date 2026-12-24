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
- The scale bar stays visible in the hair view, including when the object fills the screen. A large number in the left corner sits above that bar and follows the zoom: 0 at hair, then the organism’s hair multiple when the whole cell fills the view. The caption under that number says minimum zoom at the hair start, zoom while moving, and maximum zoom at the last part.
- The E. coli file is a teaching mesh. Its own units are not a cell size. The viewer scales the long side to a typical 2 μm. Real cells are often about 1–2 μm long, and this mesh is wider than a real cell.
- The Wen cutaway, the RCSI rod, and the Bacillus thuringiensis rod were not in micrometres. The centred exports `*-um.glb` use 1 unit = 1 μm. The cell body was scaled, not the flagella: 2 μm for the two rods, and 4 μm for Bacillus thuringiensis. Those files keep their own colours. The cutaway needs that so the opened wall stays readable.
- The generated stalk, sheath, filament, curved rod, and sporulating rod are also in micrometres. Gallionella and Leptothrix are short segments at the real width. The full stalk or sheath would be much longer.
- The chapter whole cells are in micrometres: Shewanella about 2.5 μm, Geobacter about 1.6 μm, Gallionella about 1.2 μm, Sporosarcina about 2.6 μm. Flagella and nanowire hairs on those drawings are thicker than the real filaments, and the notes say so.
- On a chapter whole cell, labels mark where the following parts sit. They appear once the cell fills the view. The molecular parts are not placed on the cell: at true scale they are nanometres wide and would not be visible. A label can be clicked to open that part.
- New protein surfaces are built from PDB coordinates and stay in ångströms. The short scale line on the card gives the long side, and on a part it also says how many times closer or wider that is than the chapter cell.
- The viewer starts on the hair comparison when the hair is wider than the organism: a 70 μm head-hair width, with the current object in the middle. Hair is the start, and the left-corner marker reads 0. The viewer then auto-zooms into the whole organism. For Shewanella that whole-cell start is 28×, because a 70 μm hair is about 28 times the 2.5 μm cell. If the organism is wider than the hair, the viewer starts on the organism. The link beside the size says “Back” and opens the object alone. “Hair” returns to the comparison.
- In hair view, the outer hair circle is cream and carries the label “hair diameter” on its right side. The label, the circle, and the hair comparison panel stay while the hair still fits the view, then hide once the zoom reaches the cell.
- Inner rings are gray dots, from 20 μm down to 2 nm, so zooming stays visible after the hair leaves the view. Once the object fills the view, those dots fade out. Zooming back out brings them back.
- Mouse scroll, and the zoom buttons, zoom this view. Zoom in from the hair until the whole organism fills the view. Keep zooming in and the whole cell grows past the viewport and goes behind the camera, then the view continues toward the smaller parts, largest part first. Each step starts from the previous zoom. The bigger object stays at its true size and grows out of the view. The smaller part starts small, at its true size, and grows as the zoom continues. The last part is the maximum zoom, and further zoom-in stops. Hair is the minimum zoom, and further zoom-out stops. Scroll back undoes the path to the hair, and zooming out moves faster than zooming in. The model holds still while the zoom is moving.
- Clicking a part card, a cell label, or a Scale row starts from the current zoom and grows into that part. The bigger object grows out of the view as the smaller part grows in.
- The Scale list shows the microscope order: biggest on top, smallest on the bottom. Hair, then the whole organism, then the parts from large to small. Zooming in moves down that list over time.
- The view switch opens Organisms, the microscope, or the installation.
- The installation at `/?install=1` is the zoom: a circle, the large zoom number, and the microscope scale beside it, biggest on top and smallest on the bottom. It starts at hair, 0, then zooms in over time until the whole cell fills the circle, then the cell goes behind the camera and the parts open in through to the end. A small caption at the top of the circle names the kind and the object, such as cell then Shewanella, or motor then Flagellar motor. Part labels on the cell, such as OmcA and Motor, base, open that part.
- Measuring the close distance moves the camera while it searches. The chosen hair or close framing is restored afterwards.
