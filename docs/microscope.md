# Microscope scenes

`/scope/` is a second page next to the organism viewer: simulated microscope views of a dish,
where each cell follows a few simple rules and the colony's movement comes out of them.

Open it with `npm run dev` → http://localhost:5174/scope/ (or `/scope/#scene=colony`).

## Installation kiosk

Petri-table first build: a Galaxy Note under a circular hood, colony running on `/scope/`. The page does not lock orientation.

- URL: `/scope/?install=1` (also honours `#install=1`). Desktop `/scope/` keeps the sandbox layout without the flag.
- Layout: perfect circle **centred**, default diameter **70%** of the short side of the **visible** viewport. Wood-dark mask around it. The compact stats bar (total, run, still, age, iron) is **hidden by default**; **Show stats** / **Hide stats** in admin brings it back inside the top of the circle. The scale sits at the bottom centre of the circle in a fixed-width slot, with the micrometre label and phase name centred under the bar. The colour legend is a compact vertical list on the left, centred vertically, and hidden until zoom is **3×** or more. A small visible admin mark sits in the bottom-right corner. **Zoom**, **Time**, **Diameter**, **X**, **Y**, pause, reset, look, seed, stats, full screen, and the Microscope / Installation switch sit in the **admin** sheet (**Hide** closes it). The same admin sheet opens from **Admin** on desktop `/scope/`. **X** and **Y** nudge the circle in pixels from centre so it can sit in the hood; the last values stay after reload. Install look defaults to **Wild Cultures**, cells coloured by state.
- The view switch opens **Organisms** or **Microscope**. The zoom installation at `/?install=1` stays behind **Admin**, for testing. That zoom starts on the colony dish, then zooms into the organism. A tap on that colony drops an iron grain. The colony view and the cell share the same circle and the same straight-down framing. The dish stays inside that circle. The dish kiosk stays at `/scope/?install=1`.
- Auto-runs. Uses the Screen Wake Lock API when the browser allows it. **Full screen** hides the browser toolbar and bottom bar (Chrome / Android). The dish is sized to the visual viewport. Add to Home screen for a standalone app with no chrome.
- How it works and the scene menu stay off the kiosk. The view switch can still open Organisms or Microscope. The zoom installation stays in Admin. Clay / ESP32 controls are v2 — not in this page.

On the Note, open https://wildcultures.vercel.app/scope/?install=1 in Chrome, tap **Full screen**, or Add to Home screen. Confirm the exact model in Settings → About phone before cutting the hood.

**Every edit:** `npm test` (Playwright smoke) must still pass `/` and `/scope/` without the flag. Kiosk circle, mask, and hidden sandbox chrome stay gated on `html.install`. Desktop `/scope/` keeps the scene panel, and it now shares the admin sheet and the view switch.

## Colony cycle (`?install=1` only)

Same dish. The story is the four phases from [Life cycle in a clay vessel](https://app.notion.com/p/43b9229a2a2381fc9cb0fd1015aa8a48). A colony starts as a small mud cluster stuck to a grain, not a full lawn. **Time** is the clock (up to 16×). Colony age is shown in days (Shewanella in wet clay: about 20 days, days to weeks in Notion). Sleep and the empty hole follow wall-clock time (`src/scope/scenes/colony/cycle.js`):

1. **Lag** — a few still cells on one grain, waking.
2. **Boom** — they divide (capped at the dish count) and swim; food is plentiful.
3. **Shift** — grains go rust → grey; this is the iron-reduction beat.
4. **Death** — only after the iron is gone. Everyone sleeps first (~3 s of real time, still visible even at 16×), then they vanish and the dish is a hole for another ~3 s, then new grains and a new cluster.

Desktop `/scope/` stays a sandbox: full dish, sliders, no story loop.

## Layout

| Path | What it is |
| --- | --- |
| `scope/index.html` | The page. |
| `src/scope/main.js` | Boots the page: picks the scene from the URL, builds the panel, shows stats and the scale bar. |
| `src/scope/stage.js` | Renderer, camera above the dish, fixed-step clock (1/60 s). Drag to pan, scroll wheel to zoom, click to drop a grain. |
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

1. **Energy**: iron pull charges the cell, swimming drains it. Empty → it stops and rests a few seconds, then another cell near the grain can take over. Motility is not a trait for life — the Harris clips show only a share moving *at a moment*, not the same rods forever. Far from iron they only jiggle.
2. **Sense**: it compares the pull now with a remembered pull (the Memory slider). If the pull is going up, it reverses less often.
3. **Swim**: run, reverse, flick. A reversal backs the cell up. When it goes forward again, it flicks about 90° to a new direction. Speed rises with the pull (electrokinesis).
4. **Jiggle**: Brownian motion on position and heading, for all cells.
5. **Breathe**: a cell touching a grain uses it up. The grain shrinks and turns from rust to grey. Grains are drawn as ferrihydrite raspberries — round drupelets in a 3D clump, not a star or a flat orange dot. The kiosk colony only sleeps once the fruit is gone.
6. **Flavins**: cells leak flavins, more when they are breathing on iron. Flavins spread and fade, and stretch a grain's reach, so a crowd wakes up cells further out.
7. **Bump**: overlapping rods push apart and turn a little toward lining up.
8. **Wall**: a cell that hits the dish wall slides along it.

Click the dish to drop an iron grain. "Colour by state" shows still / running / reversing / flick / at iron.

### Grounding (measured) vs tuned

- Swimming ≈ 16 µm/s, up to 40–80 µm/s near iron or manganese oxide; cells far from an acceptor stop and only show Brownian motion; the active zone is within ~200 µm, wider (~550 µm) with an electron shuttle. Harris et al., PNAS — https://pmc.ncbi.nlm.nih.gov/articles/PMC2806741
- Run–reverse–flick with one polar flagellum. Kühn et al. 2017 — https://pmc.ncbi.nlm.nih.gov/articles/PMC5474801
- Reference clip: Barstow Lab, "Shewanella oneidensis MR-1" — https://www.youtube.com/watch?v=9bsQRCs2_AM
- Tuned for the eye, not measured: energy numbers, flavin diffusion (slowed down so the cloud stays visible), jiggle (default 1.5× true), bump alignment, grain appetite. Grain meshes are scaled-up ferrihydrite raspberry aggregates (real crystallites are nm; the dish shows the clump).

### Performance

Simulation runs on the CPU. About 4 ms per step at 3000 cells; fine at 1× time, drops time at 8×. Past ~5000 cells, move the step to the GPU.

## Later (not built)

- Zoom in to single cells with the camera, and show the reason behind each move (pull, memory, bump).
- Swap the rods for the Shewanella GLB (a low-poly version for the crowd).
- Cells dividing; a second species (iron-oxidisers) in an oxygen band, leaving stalk trails.
- HyperFrames export once the form is settled (keep runs seeded so they can be replayed).
