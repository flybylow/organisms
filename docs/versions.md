# Organism viewer — versions

Use this before comparing **live** vs **local** or cutting board footage.  
`package.json` `version` is the release label; git `main` is source of truth.

## Releases

| Label | Git (main) | What changed | Typical URL |
| --- | --- | --- | --- |
| **0.0.1** | `cd55196` and earlier | Chapter dropdown; **Prev/Next** walk **28 steps**; `1 / 28`; **WHOLE CELL** line; **Compare** inside header; corner source line | Was live on wildcultures.vercel.app **22 Dec 2026** (deploy lag) |
| **0.2.0** | `2ee817f` | Title row: dropdown + **`1 / 5` organisms** + **← →**; **Parts** cards; fact widget; **Media** tray under header; `/scope/` dish; smoke tests | `main` on GitHub; use `npm run dev` until Vercel redeploys |
| **0.2.1** | (this deploy) | **Installation** stays on the colony; **View** switch docs; **Info** panel on Organisms; **Colony** dial hook (`src/scope/dial.js`); ring tweaks; expanded smoke (`/?install=1`, `/ring/`) | wildcultures.vercel.app after `main` push |

## How to read the header (0.2.0)

| Control | Does |
| --- | --- |
| Chapter dropdown | Jump to any chapter’s whole cell |
| `n / 5` | Which **organism** (five chapters, excluding “Also”) |
| ← → | Previous / next **organism**, not step |
| Scale list and parts cards | Hair, whole cell, then parts from large to small. Zoom and part clicks follow that order, starting from the previous zoom. |
| View switch | Organisms, Colony, Installation, Ring. Separate pages, see [views.md](views.md). |
| Media | External refs (microscopy, film, links) for current step |

## Wild Cultures board (separate repo)

| Label | Repo | Git | Board slice |
| --- | --- | --- | --- |
| Board **Dec-19** | `living-cultures` | `68317f3` | Through `#update-printed` on https://humanmachine.art |
| Board **Dec-19 + organisms** | `living-cultures` | local on `site-v2` (not on live humanmachine.art yet) | `#update-organisms` + film tile; viewer deploy on Vercel is separate |

Board HTML version ≠ viewer version. Match board copy to the viewer **after** you deploy a viewer label.

## Check what’s running

```bash
# Viewer commit
cd ~/dev/organisms && git rev-parse --short HEAD && node -p "require('./package.json').version"

# Local preview (always current main)
npm run dev   # http://localhost:5174/
```

After Vercel deploy, hard-reload wildcultures.vercel.app and confirm header matches **0.2.0** (arrows + `1 / 5`, Parts row), not Prev/Next + `1 / 28`.