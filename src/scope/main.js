// The microscope page: one stage, one scene at a time, a panel built from the scene's parameters.
// Open /scope/ (or /scope/#scene=colony).

import { Stage } from "./stage.js";
import { createRng } from "./rng.js";
import { LOOKS } from "./looks.js";
import { buildPanel, defaultsOf } from "./panel.js";
import { SCENES, findScene } from "./scenes/index.js";

const canvas = document.querySelector("#view");
const sceneSelect = document.querySelector("#scene-select");
const subtitleEl = document.querySelector("#scene-subtitle");
const aboutEl = document.querySelector("#scene-about");
const statsEl = document.querySelector("#stats");
const legendEl = document.querySelector("#legend");
const controlsEl = document.querySelector("#controls");
const panelEl = document.querySelector("#panel");
const clockEl = document.querySelector("#clock");
const pauseBtn = document.querySelector("#pause");
const stepBtn = document.querySelector("#step");
const resetBtn = document.querySelector("#reset");
const panelBtn = document.querySelector("#toggle-panel");
const scaleBar = document.querySelector("#scale-bar");
const scaleLabel = document.querySelector("#scale-label");

const stage = new Stage(canvas);
let def = null; // scene module
let params = null; // live parameter values for the current scene
let scene = null; // running scene instance

for (const s of SCENES) {
  const o = document.createElement("option");
  o.value = s.id;
  o.textContent = s.title;
  sceneSelect.append(o);
}

function lookOf(p) {
  return LOOKS[p.look] ?? LOOKS.phase;
}

function start(id, keepParams = false) {
  const next = findScene(id);
  if (scene) scene.dispose();
  if (!keepParams || def !== next) params = defaultsOf(next.params);
  def = next;
  sceneSelect.value = def.id;
  subtitleEl.textContent = def.subtitle;
  aboutEl.textContent = def.about;
  stage.setDish(def.dishRadius);
  const look = lookOf(params);
  stage.setBackground(look.background);
  document.documentElement.style.setProperty("--ink", look.ink);
  stage.timeScale = params.timeScale ?? 1;
  stage.resetClock();
  scene = def.create({ stage, params, rng: createRng(params.seed ?? 1), look });
  stage.onStep = (dt) => scene.step(dt);
  stage.onFrame = frame;
  buildPanel(controlsEl, def.params, params, changed);
  scene.draw();
}

function changed(p) {
  if (p.rebuild) return start(def.id, true);
  if (p.key === "timeScale") stage.timeScale = params.timeScale;
  if (p.key === "look") {
    const look = lookOf(params);
    stage.setBackground(look.background);
    document.documentElement.style.setProperty("--ink", look.ink);
    scene.setLook(look);
    return;
  }
  scene.paramChanged?.(p.key);
}

let statsClock = 0;
function frame() {
  scene.draw();
  clockEl.textContent = formatTime(stage.simTime);
  updateScale();
  if (--statsClock <= 0) {
    statsClock = 10;
    statsEl.replaceChildren(
      ...scene.stats().map(([k, v]) => {
        const row = document.createElement("div");
        const a = document.createElement("span");
        const b = document.createElement("b");
        a.textContent = k;
        b.textContent = v;
        row.append(a, b);
        return row;
      }),
    );
    const legend = scene.legend?.() ?? [];
    legendEl.hidden = legend.length === 0;
    legendEl.replaceChildren(
      ...legend.map(([c, label]) => {
        const item = document.createElement("span");
        const sw = document.createElement("i");
        sw.style.background = c;
        item.append(sw, label);
        return item;
      }),
    );
  }
}

function updateScale() {
  const ppu = stage.pixelsPerUm();
  const options = [1, 2, 5, 10, 20, 50, 100];
  const um = options.find((u) => u * ppu >= 60) ?? 100;
  scaleBar.style.width = `${um * ppu}px`;
  scaleLabel.textContent = `${um} µm`;
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

pauseBtn.addEventListener("click", () => {
  stage.running = !stage.running;
  pauseBtn.textContent = stage.running ? "Pause" : "Play";
});
stepBtn.addEventListener("click", () => {
  stage.running = false;
  pauseBtn.textContent = "Play";
  stage.stepOnce();
});
resetBtn.addEventListener("click", () => start(def.id, true));
panelBtn.addEventListener("click", () => {
  panelEl.hidden = !panelEl.hidden;
});
sceneSelect.addEventListener("change", () => {
  location.hash = `scene=${sceneSelect.value}`;
});
window.addEventListener("hashchange", () => start(sceneFromHash()));
window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (e.code === "Space") {
    e.preventDefault();
    pauseBtn.click();
  }
});

let downAt = null;
canvas.addEventListener("pointerdown", (e) => (downAt = { x: e.clientX, y: e.clientY }));
canvas.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  scene.pointer?.(stage.pick(e), e);
});

function sceneFromHash() {
  return new URLSearchParams(location.hash.slice(1)).get("scene") ?? SCENES[0].id;
}

start(sceneFromHash());

// Handy from the browser console: scope.params, scope.stage
window.scope = {
  get params() {
    return params;
  },
  stage,
};
