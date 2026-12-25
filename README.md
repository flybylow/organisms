# Organisms

Viewer for Wild Cultures organism models.

```bash
npm install
npm run dev
```

Open http://localhost:5174 — **Organisms** at `/`, **Colony** at `/scope/`, **Installation** at `/?install=1`, **Ring** at `/ring/`. After kiosk or layout edits, `npm test` (dev server on 5174) must still pass `/` and `/scope/` without `?install=1`.

Meshes live in `models/`, one folder per model. Each folder has the GLB and a `CREDIT.txt` with the source, download link, and licence. The viewer order is `src/chapters.json`: five chapters, each starting on the whole cell, with the earlier study models at the end.
