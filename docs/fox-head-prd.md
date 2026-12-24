# PRD — Fox-head look-into (7CGO ring)

24 Dec 2026. Launch this as the next `/ring/` build.

Art installation from the real flagellar motor. The **fox-head** is the ID: one repeating subunit from the original 7CGO photo, a line of them that look into each other the way they do in life, then close into a circle. Other repeating bands in the same photo are bases for later rings.

This is not the kinetic stacked-disc coupon and not Specimens. Do **not** rewrite the specimen PRD. Do **not** put Ring in the Galaxy Note view switch until a coupon exists.

---

## Why

The NIH 16386 / PDB **7CGO** surface (Salmonella motor-hook, Tan et al., *Cell* 2021) is a stack of closed rings. If you zoom the photo, each ring is the same element over and over. Divide a ring horizontally and the repeating knob reads as a **fox head / skull**. That is the ID.

We have been modelling a blob, then a stuck-on eye, then a voxel potato. The photo is the reading. The atomic packing is how they look into each other. The installation is those two things made as a part you can hold: one solid, Mini PLA first, clay later.

---

## What “look into each other” means in life

Source: 7CGO, Tan et al. 2021; LP-ring bushing, Yamaguchi et al. 2021 (*Nat Commun*). Counts below are *Salmonella*.

The fox-head reading is the **L-ring**: 26 FlgH protomers. Each FlgH is an oblique **arrow**. It does not sit beside its neighbours. It looks into them:

| In life | What that is | For the part |
| --- | --- | --- |
| Each FlgH contacts **six** others (H±1, H±2, H±3) | Crossed inner and outer β-barrels (sheets S1 and S2) | The lock is overlap, not a face-to-face bump |
| S1 of one binds the **prior two**; S2 binds the **next two** | You cannot pull one out without tearing the circle | Last looks into first because it is already a closed 26-fold |
| FlgI (P-ring) is a twisted **V**; RBM2 is **head-tail** β-sheet | One chain continues into the next | Inner bend / C is a reading of this, not a random hook |
| L:P hanger is **1 FlgH to 4 FlgI** | LP is one bushing; the rod turns inside | In the bacterium LP stays still. Installation may freeze or turn it — say so on the label |
| Rod subunits **interlock** along a helix | Prayer-wheel packing | Later rings, not this fox-head line |
| MS ring **34** FliF; hook **33** FlgE | Different counts, different patterns | Isolate as other ring bases, do not mix into the first part |

The form we go deeper on is that **overlap**. Neighbours share volume. A seam that looks like two balls stacked is wrong. A cartoon snout with a neck is wrong. One volume, looking into the next, last into first.

26 is the real L-ring count. 12 was an MVP for the lab. The build may start at 12 for print, but the lock must still close as if it were a ring, and the photo isolations should stay honest about 26.

---

## The photo — isolate before inventing

Original: `public/ref/7cgo.png` (copy of `~/dev/stepper/flagellar-motor/docs/reference/sectionsn_an.png`, 870×1166). NIH 3D 16386.

First work is **zoom**. Find the repeating element, crop it, name it. Existing trials live in `public/ref/patterns/` (brim, neck, barrel, fox). They are not finished isolations. The build should zoom until one subunit fills the frame.

| Pattern | Where on 7CGO | Use |
| --- | --- | --- |
| **Fox** (ID) | One L-brim knob, or one vertical column of the stacked globules that reads as a skull | The connecting line. This ring. |
| **Brim** | L-ring hat, repeating around | Same family, whole circle |
| **Neck** | Tight stacked globule rows under the brim (P / rod bushing look) | Next ring base |
| **Barrel** | Wider MS / C texture | Later ring base |
| Hook | Helical, not a closed ring of matching heads | Out of this PRD |

The 7CGO GLB is clothes, not the print mesh. Scan slurry is not an object. The photo is the reading; the part is modelled from that reading plus the packing above.

---

## Product

### One line you can connect

- One part: **fox head**. Not three stacked rings. Not a vase. Not a scan wedge.
- Inner lock so each looks into the next the way FlgH looks into H±1 / H±2.
- A **row** of N parts, last looking into a ghost of the first.
- The same parts close into a **circle** on the Mini disk (bottom plate, top cap, screw — already in `/ring/`).
- Evolution is allowed (start → end over steps) but lock faces stay matchable. Genes change the face, not the lock.

### One solid

- Mini PLA. Print as one volume (voxel remesh / smooth union is fine; two meshes stacked is not).
- Spiral vase is optional for later skins, not the look of this part.
- Sturdy enough that clay can come later (built in, because clay shrinks). Not this coupon.

### Installation (later, not this build)

A circle of fox-heads you can walk around, that reads as the motor and as a line of organisms looking into each other. Kinetic motor (fixed rod, skins, gears) is a **sibling** track — [Notion interlocking plan](https://app.notion.com/p/4409229a2a238131a79ee168e1530ddb). Layer switching is Option A in `/ring/` — [layer-clutch.md](layer-clutch.md). This PRD is the **subunit / look-into** track.

---

## This build (launch)

Do this, in order. Stop after the print coupon unless asked.

### 1. See

- Zoom the original photo until **one fox-head element** is obvious. Crop it. Put it in the `/ring/` photo well as the ID.
- Zoom **two other** repeating patterns (brim row, neck row). Same well, switcher. Label them as other ring bases, not as this part.
- Keep the full 7CGO in view so the reading stays honest.

### 2. Packing, not cartoon

- Rebuild the 3D fox-head so it is one volume whose **lock is a reading of FlgH overlap** (looks into the next, last into first).
- Eye / organism swell may stay if it grows out of the body. No stuck-on ball, no hex neck, no three-part stack.
- Show the overlap in Head, then the line in Row, then the close in Circle.

### 3. Counts

- Lab may keep 8–16 for print.
- UI copy and photo isolations must say the real L-ring is **26**.
- Do not silently treat 12 as biology.

### 4. Print coupon (only when the look is right)

- One Mini PLA fox-head, one solid, inner lock.
- Two neighbours that actually nest (print two, push together).
- STL from the same mesh as `/ring/`. Do not send to the printer unless asked.

Pass: from a metre away it is a fox-head from the photo; in the hand it is one object; two of them look into each other without a visible stacked seam.

---

## Out of scope

- Specimen family tree / grown vessels PRD (Notion). Linear morph here may *echo* that later; do not merge the repos.
- Kiosk, Galaxy Note view switch, ESP32 dial.
- Full kinetic gears, 608 bearings, lamp rod (interlocking plan).
- Ceramic / clay shrinkage.
- Using the 7CGO GLB as the printed skin.
- Modelling brim, neck, barrel as 3D rings in this build — isolate in the photo only.

---

## Constraints (still in force)

- Docs in `docs/`. This file is the PRD.
- Lab stays at `http://localhost:5174/ring/`.
- CAD / v4_Fit stays in `~/dev/stepper/flagellar-motor`.
- `npm test` after kiosk-adjacent edits; this build should not touch `/` or `/scope/`.
- Do not copy `send_to_printer/printer.json`. Do not print unless asked.

---

## Success

- You can point at the zoomed photo and at the 3D part and they are the same ID.
- Row: each looks into the next; last into first.
- Circle: they close.
- Two printed neighbours nest.
- A second person can see the fox-head in the photo without being told.

---

## Open

1. Is the fox-head one L-ring FlgH, or a vertical column of three stacked globules (the old “divide the screenshot in three” reading)? Decide from the zoom, then freeze the ID.
2. 12 for the coupon vs 26 for the installation.
3. Does the inner lock copy S1/S2 overlap, or keep a simple C that only *means* that overlap?
4. LP stays still in the cell. Does the installation freeze the ring and turn something inside, or turn the ring (artistic liberty — label it)?

---

## Sources

- Photo: `public/ref/7cgo.png` · NIH 3D [16386](https://3d.nih.gov/doi/16386/2)
- PDB [7CGO](https://www.rcsb.org/structure/7CGO) · EMDB EMD-30359
- Tan et al., *Cell* 2021, [10.1016/j.cell.2021.03.057](https://www.cell.com/cell/fulltext/S0092-8674(21)00430-X) — FlgH arrow, 26-fold, six-neighbour overlap, 1:4 L–P hanger
- Yamaguchi et al., *Nat Commun* 2021, [PMC8298488](https://pmc.ncbi.nlm.nih.gov/articles/PMC8298488/) — LP bushing, FlgH contacts six, FlgI contacts two
- Lab: `docs/ring.md` · Notion [interlocking plan](https://app.notion.com/p/4409229a2a238131a79ee168e1530ddb)

---

## Launch prompt

Paste into a new build:

> Read `docs/fox-head-prd.md`. Isolate the fox-head and two other repeating patterns from `public/ref/7cgo.png` by zooming until one element fills the frame. Rebuild the `/ring/` part as one Mini PLA volume whose lock is a reading of how 7CGO FlgH subunits look into each other (last into first). Head / Row / Circle. Do not rewrite the specimen PRD. Do not print unless asked. Do not add Ring to the kiosk view switch.
