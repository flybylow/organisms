# Ring — printed skeleton, then printed skin

Mini lab at `/ring/`. Not the kiosk, not a chapter.

**Head** is one L-ring subunit, read from Tan et al. 2021 (7CGO) and Yamaguchi et al. 2021. A coarse marching-cubes grid keeps the surface chunky. Prints as **one Mini PLA solid**. Faces point outward. A rear peg plugs into the block.

Start is the free FlgH: a short body and a loose outer loop, before the ring closes. **Reach** lengthens the two crossed sheets. **Lean** sets the oblique arrow. **Node** roughens the skin. Assembled, S1 leans inward and reaches the prior subunits; S2 leans outward and reaches the next. That overlap is the lock. **Steps** (1–12) run from the free subunit toward that arrow.

Spiral vase is optional, not the look.

**Look in** sets how far each sheet enters the next. **Row** is all twelve in a line, faces toward the front, sheets entering sideways. **Ring** uses the same pitch, faces outward, and sizes the discs so each peg still meets its block.

The **skeleton is reusable**: hollow tube, two hub discs, top and bottom plates, metal wire, blocks on the rim. Print it once. **Heads clip on the outside**: a real rectangular peg (not a voxel) on the hole axis, 0.22 mm per side of Mini PLA clearance, 0.2 mm short of the hole floor. **Plates** in Admin shows or hides the top and bottom so you can check they hold the ring. **STL head** and **STL skeleton** download Mini PLA files. Do not send to the printer unless asked.

Print coupon is the **lamp stack**: plates and washers on the iron wire. Paper clay around each plate is the ID. Do not print marching-cubes heads.

- Blend: `~/dev/stepper/flagellar-motor/scenes/fox_bed.blend` — two Ø20 stacks and one Ø32 stack, three plates deep with washers between. Wire is metal.
- Bambu plate: `~/dev/stepper/flagellar-motor/print/fox-bed/fox-bed-plate.3mf` — 6× small plate, 3× large plate, 6× washer. Hole Ø 3.6 for the Ø 3 wire. Not sent to the A1 unless asked.
- Iron wire through the axis, not printed. 1 unit = 1 mm. Does not touch `v4_Fit`.
- After it prints: plate, washer, plate, washer, plate on each rod, then clay on the rims.
- Notion: coupon page under the Kinetic Flagellar Motor PRD.

**Pin in / Pin out** is Option A: inner collar turns with the tube; the fox-head ring rides on a slip. Pin in bridges them (ring turns). Pin out parks the ring on a stop. See [layer-clutch.md](layer-clutch.md).

The real L-ring is 26 FlgH. The lab may stay at 8–16. P-ring assembly comes first, around the rod; the L-ring closes on that template. In the motor the distal rod turns inside the LP ring. Tan reports a gap between the L-ring and the FlgG rod, held by charge. Yamaguchi reads the same bushing as a mixed-charge bearing.

The 7CGO photo stays as the reading. `/ring/` opens on **Ring**, with **Admin** already open. Hide closes the panel. The top-right switch is **Organisms**, **Colony**, **Installation**, **Ring**. Moving a slider rebuilds the mesh straight away. Next build: [fox-head-prd.md](fox-head-prd.md) — isolate the fox-head from the photo, lock from real FlgH overlap, line then circle.

CAD for the hub stays in `~/dev/stepper/flagellar-motor` (`v4_Fit`). Layer clutch (some rings turn, some stay, pin to switch) is later: [layer-clutch.md](layer-clutch.md).

Do not add Ring to the Galaxy Note view switch until a coupon exists.
