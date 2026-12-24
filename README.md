# Organisms

Viewer for Wild Cultures organism models.

```bash
npm install
npm run dev
```

Open http://localhost:5174 — viewer at `/`, microscope dish at `/scope/`, ring lab at `/ring/` (Head / Row / Ring). After kiosk or layout edits, `npm test` (dev server on 5174) must still pass `/` and `/scope/` without `?install=1`.

Meshes live in `models/`, one folder per model. Each folder has the GLB and a `CREDIT.txt` with the source, download link, and licence. The viewer order is `src/chapters.json`: five chapters, each starting on the whole cell, with the earlier study models at the end.
