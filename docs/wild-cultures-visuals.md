# Wild Cultures visuals — organism viewer

**Planned capture day: 20 December 2026.**

Stills and screen recordings for the Wild Cultures site come from the organism viewer. **Cuts and timeline work live in videoEdits**, not in this repo. Only finished exports go to [living-cultures](https://github.com/flybylow/living-cultures) via `tools/publish_board.py`.

## Viewer source

| | |
| --- | --- |
| Local | `/Users/warddem/dev/organisms` |
| Dev | `npm run dev` → http://localhost:5174 |
| Public | https://wildcultures.vercel.app |
| GitHub | https://github.com/flybylow/organisms |

Use the ← → arrows on the organism name to move between chapters. Parts of the current cell sit in the **Parts** cards underneath. Do not return to a flat list of leftover cylinder cells.

## What to capture (20 Dec 2026)

For each of the five chapters, one pass:

1. **Whole cell** — overview with part labels visible; slow spin or a calm angle.
2. **One part** — first protein or structure after the cell (step 2), filled frame.
3. **Compare width** — hair view after auto-zoom settles; scale bar visible.

Chapters: Shewanella, Geobacter, Gallionella, Bacillus, Sporosarcina.

Optional B-roll: organism arrows, click a Parts card, click a part label on the cell.

Drop raw files into:

`~/dev/videoEdits/footage/organisms/2026-12-20/`

Suggested names: `shewanella-whole.mp4`, `shewanella-mtrcab.mp4`, `shewanella-hair.mp4`, and so on.

## Where video edits happen

| | |
| --- | --- |
| HyperFrames / Studio | `~/dev/videoEdits` |
| Wild Cultures board timeline | `~/dev/videoEdits/projects/board` |
| **Organism chapter cut (new)** | `~/dev/videoEdits/projects/organisms-chapters` |
| Publish to site | `~/dev/arty/living-cultures` → `python3 tools/publish_board.py` |

Edit and render in **organisms-chapters** (or add scenes into **board** if this becomes an update slide). Do not build timelines inside the organisms repo.

## After capture

1. Screen record or export at 1920×1080 where possible.
2. See `SHOTLIST.md` in the footage folder for filenames.
3. Edit `_template/examples/organisms-chapters.json` (or the project `spec.json` copy), then:
   `python3 _template/gen.py _template/examples/organisms-chapters.json --out projects/organisms-chapters --force`
4. `cd ~/dev/videoEdits/projects/organisms-chapters` → HyperFrames `check`, `preview` (port 3007), `render`.
4. Copy approved MP4/JPG into `living-cultures` board footage only when ready for the site.