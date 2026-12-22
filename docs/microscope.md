# Microscope scenes

`/scope/` is a second page next to the organism viewer: simulated microscope views of a dish,
where each cell follows a few simple rules and the colony's movement comes out of them.

Open it with `npm run dev` → http://localhost:5174/scope/ (or `/scope/#scene=colony`).

## Installation kiosk

Petri-table first build: a Galaxy Note in landscape under a circular hood, colony running on `/scope/`.

- URL: `/scope/?install=1` (also honours `#install=1`). Desktop `/scope/` is unchanged without the flag.
- Layout: perfect circle on the **left**, diameter = the short side of the viewport (the physical ~60–70 mm hole sits over this). Wood-dark mask around it. On-screen controls in a **right strip** (~32% of landscape width, min 220px): pause, reset, zoom +/−, look (Microscope / Wild Cultures), time, seed.
- Auto-runs. Uses the Screen Wake Lock API when the browser allows it.
- No Organisms link, How it works, or scene menu. Clay / ESP32 controls are v2 — not in this page.

On the Note, open that URL fullscreen in Chrome (Add to Home screen). Confirm the exact model in Settings → About phone before cutting the hood.

**Every edit:** `npm test` (Playwright smoke) must still pass `/` and `/scope/` without the flag. Kiosk CSS and chrome are gated on `html.install` only — do not change the default layout, camera square, or hide the scene panel except under that class.

## Colony cycle (not looping yet)

Wild Cultures' four phases for a closed vessel ([Life cycle in a clay vessel](https://app.notion.com/p/43b9229a2a2381fc9cb0fd1015aa8a48)):

1. **Lag** — waking up.
2. **Boom** — food plentiful, cells double.
3. **Stationary / the shift** — easy food runs low; this is when iron reduction happens.
4. **Death** — food gone or clay dries.

The dish already has food going away: grains shrink rust → grey, `iron.remaining()` falls, cells go still. Food does not come back, and cells do not divide or die — boom is swimming, not population. A kiosk loop (install-only) can restock grains when iron is spent, then rest, then reset. That is the cheap way to see start → live → end on the table. Division and a second species stay later.

## Layout

| Path | What it is |
| --- | --- |
| `scope/index.html` | The page. |
| `src/scope/main.js` | Boots the page: picks the scene from the URL, builds the panel, shows stats and the scale bar. |
| `src/scope/stage.js` | Renderer, camera above the dish, fixed-step clock (1/60 s), pause/step, click-to-dish picking. |
| `src/scope/dish.js` | The round dish floor (the circular mask). Can paint two fields and contour rings. |
| `src/scope/field.js` | A grid over the dish for anything that spreads in the water: diffuse, fade, sample, deposit. |
| `src/scope/panel.js` | Builds the sliders and toggles from a scene's parameter list. |
| `src/scope/looks.js` | Colour sets: **Microscope** (phase contrast) and **Wild Cultures** (board palette). |
| `src/scope/rng.js` | Seeded random numbers: the same seed gives the same run. |
| `src/scope/scenes/index.js` | The list of scenes, and the shape a scene must have. |
| `src/scope/scenes/colony/` | First scene: Shewanella and iron grains. |

Units everywhere: 1 = 1 µm (same as the cell models), time in seconds. The camera is a perspective
camera looking straight down, so a later version can fly in to single cells.

## Add a scene

1. Copy `src/scope/scenes/colony/` to a new folder.
2. Change `id`, `title`, `subtitle`, `about`, `dishRadius` and `params` in its `index.js`.
3. Write `create({ stage, params, rng, look })`, returning `step(dt)`, `draw()`, `setLook(look)`,
   `stats()`, `dispose()`, and optionally `legend()`, `paramChanged(key)` and `pointer(point)`.
4. Add it to `SCENES` in `src/scope/scenes/index.js`. It appears in the scene menu.

Keep the rules for one organism in its own file (like `cells.js`), so they can be read on their own.

## Colony scene: the rules

Each cell only knows what is where it sits. Every step (`cells.js`):

1. **Energy**: iron pull charges the cell, swimming drains it. Empty → it stops and only jiggles. Charged → it swims.
2. **Sense**: it compares the pull now with a remembered pull (the Memory slider). If the pull is going up, it reverses less often.
3. **Swim**: run, reverse, flick. A reversal backs the cell up. When it goes forward again, it flicks about 90° to a new direction. Speed rises with the pull (electrokinesis).
4. **Jiggle**: Brownian motion on position and heading, for all cells.
5. **Breathe**: a cell touching a grain uses it up. The grain shrinks and turns from rust to grey.
6. **Flavins**: cells leak flavins, more when they are breathing on iron. Flavins spread and fade, and stretch a grain's reach, so a crowd wakes up cells further out.
7. **Bump**: overlapping rods push apart and turn a little toward lining up.
8. **Wall**: a cell that hits the dish wall slides along it.

Click the dish to drop an iron grain. "Colour by state" shows still / running / reversing / flick / at iron.

### Grounding (measured) vs tuned

- Swimming ≈ 16 µm/s, up to 40–80 µm/s near iron or manganese oxide; cells far from an acceptor stop and only show Brownian motion; the active zone is within ~200 µm, wider (~550 µm) with an electron shuttle. Harris et al., PNAS — https://pmc.ncbi.nlm.nih.gov/articles/PMC2806741
- Run–reverse–flick with one polar flagellum. Kühn et al. 2017 — https://pmc.ncbi.nlm.nih.gov/articles/PMC5474801
- Reference clip: Barstow Lab, "Shewanella oneidensis MR-1" — https://www.youtube.com/watch?v=9bsQRCs2_AM
- Tuned for the eye, not measured: energy numbers, flavin diffusion (slowed down so the cloud stays visible), jiggle (default 1.5× true), bump alignment, grain appetite.

### Performance

Simulation runs on the CPU. About 4 ms per step at 3000 cells; fine at 1× time, drops time at 8×. Past ~5000 cells, move the step to the GPU.

## Later (not built)

- Zoom in to single cells with the camera, and show the reason behind each move (pull, memory, bump).
- Swap the rods for the Shewanella GLB (a low-poly version for the crowd).
- Cells dividing; a second species (iron-oxidisers) in an oxygen band, leaving stalk trails.
- HyperFrames export once the form is settled (keep runs seeded so they can be replayed).
