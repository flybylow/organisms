# Deploy inventory (Wild Cultures stack)

Viewer release labels: [versions.md](versions.md) (`package.json` + git).

| Project | Local path | GitHub | Vercel project | URLs |
| --- | --- | --- | --- | --- |
| Organism viewer | `/Users/warddem/dev/organisms` | `flybylow/organisms` | `organisms` | https://wildcultures.vercel.app · https://organisms.vercel.app (share whole cell: `/#chapter=shewanella&step=0`) |
| humanmachine.art site | `/Users/warddem/dev/arty/living-cultures` | (check remote) | `livingcultures` | https://humanmachine.art · https://www.humanmachine.art |
| Wild Cultures board (video) | `/Users/warddem/dev/videoEdits/projects/board` | local | — | Studio port 3005; web via `publish_board` |
| Organism chapter video (draft) | `/Users/warddem/dev/videoEdits/projects/organisms-chapters` | local | — | Capture **20 Dec 2026** |
| Specimens sketchbook | `/Users/warddem/dev/specimens` | (check remote) | — | — |
| A1 / Blender workshop (local) | `/Users/warddem/dev/stepper` | none (keep local) | — | Subfolders: `extruder_60ml`, `extruder_stand`, `penholder`, `lamp`, `flagellar-motor`. Send script: `send_to_printer/` |

Video edits and HyperFrames timelines stay under `/Users/warddem/dev/videoEdits`. Finished exports only go into `living-cultures` or the site repo you publish from.

`~/dev/stepper` is local print CAD only. Do not put `printer.json` in git. The flagellar motor PRD is in Notion; the Mini blend will live in `stepper/flagellar-motor/scenes/`.