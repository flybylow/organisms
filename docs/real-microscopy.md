# Real microscopy & video references

The viewer’s **Compare** strip (left panel, above **More info**) lists microscope stills and embedded videos that sit next to the 3D models. Data lives in `src/media-references.json`; editorial notes and the full table are in Notion:

[Microscopy & video references — real visuals, growth & replication](https://app.notion.com/p/43b9229a2a2381119dcaefcef6958524)

## Behaviour

- **Overview only on step 0** — cell-level stills and films (`steps: [0]`).
- **Part steps** — show the Compare strip only when an item lists that step in `steps` (e.g. endospore stain on Bacillus step 3). No repeating overview cards on part views.
- **Hosted still / embed** — click opens the in-viewer overlay (Esc, ×, backdrop to close). Source and comparison text sit in the overlay.
- **Publisher / external figure** — set `"openExternal": true`; click opens the source URL in a **new tab** (no overlay).
- Deep link overlay: `#chapter=…&step=…&ref=<id>` (overlay items only).

## Adding an item

1. Add an entry to `items` in `src/media-references.json` with required `steps: […]`.
2. `kind`: `image`, `embed`, or `video` for in-viewer overlay; `openExternal: true` for link-out only.
3. Prefer **Commons / CC** URLs or **embed** for YouTube; use `stainNote` when colour is from stain.

## Image weight & thumbnails

- **Overlay (`src`)** — use Commons **1280px** JPEG/PNG derivatives (`thumb.wikimedia.org/.../1280px-...`), not multi‑megabyte originals.
- **Tray (`thumb`)** — Commons **330px** derivative (reliable; do not upscale to 480px — Wikimedia returns 400). Crop with `thumbFocus` (`object-position`). Optional `overlayFocus` for the overlay.
- **↗** cards open the publisher page; **⤢** cards preview in the viewer.
- For print/installation inspiration, pick stills with strong composition first; tune `thumbFocus` to the sculptural detail (cell chains, stalks, filaments).