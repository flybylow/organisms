// The microscope page: one stage, one scene at a time, a panel built from the scene's parameters.
// Open /scope/ (or /scope/#scene=colony). Landscape kiosk: /scope/?install=1 (or #install=1).

import { Stage } from "./stage.js";
import { createRng } from "./rng.js";
import { LOOKS } from "./looks.js";
import { buildPanel, defaultsOf } from "./panel.js";
import { SCENES, findScene } from "./scenes/index.js";

function flag(key) {
  const fromSearch = new URLSearchParams(location.search).get(key);
  if (fromSearch !== null) return fromSearch;
  return new URLSearchParams(location.hash.replace(/^#/, "")).get(key);
}

function isInstall() {
  return flag("install") === "1";
}

let install = isInstall();
if (install) {
  document.documentElement.classList.add("install");
  document.body.classList.add("install");
  const viewport = document.querySelector('meta[name="viewport"]');
  viewport?.setAttribute(
    "content",
    "width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no",
  );
}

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
const kioskPauseBtn = document.querySelector("#kiosk-pause");
const kioskResetBtn = document.querySelector("#kiosk-reset");
const kioskZoomIn = document.querySelector("#kiosk-zoom-in");
const kioskZoomOut = document.querySelector("#kiosk-zoom-out");
const kioskZoomRead = document.querySelector("#kiosk-zoom-read");
const kioskTime = document.querySelector("#kiosk-time");
const kioskTimeRead = document.querySelector("#kiosk-time-read");
const kioskSeed = document.querySelector("#kiosk-seed");
const kioskSeedRead = document.querySelector("#kiosk-seed-read");
const kioskClock = document.querySelector("#kiosk-clock");
const kioskLookBtns = [...document.querySelectorAll("[data-look]")];

const stage = new Stage(canvas);
if (install) stage.margin = 1.02;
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
  if (install) {
    setRunning(true);
    syncKiosk();
  }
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
  const t = formatTime(stage.simTime);
  clockEl.textContent = t;
  if (kioskClock) kioskClock.textContent = t;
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

function setRunning(on) {
  stage.running = on;
  const label = on ? "Pause" : "Play";
  pauseBtn.textContent = label;
  if (kioskPauseBtn) kioskPauseBtn.textContent = label;
}

pauseBtn.addEventListener("click", () => setRunning(!stage.running));
stepBtn.addEventListener("click", () => {
  setRunning(false);
  stage.stepOnce();
});
resetBtn.addEventListener("click", () => start(def.id, true));
panelBtn.addEventListener("click", () => {
  panelEl.hidden = !panelEl.hidden;
});
sceneSelect.addEventListener("change", () => {
  location.hash = `scene=${sceneSelect.value}`;
});
window.addEventListener("hashchange", () => {
  const next = isInstall();
  if (next !== install) {
    install = next;
    document.documentElement.classList.toggle("install", install);
    document.body.classList.toggle("install", install);
    stage.margin = install ? 1.02 : 1.08;
    if (install) {
      document.querySelector('meta[name="viewport"]')?.setAttribute(
        "content",
        "width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no",
      );
      keepAwake();
    }
    stage.resize();
  }
  start(sceneFromHash());
});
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

function syncKiosk() {
  if (!install || !params) return;
  kioskLookBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.look === params.look));
  });
  if (kioskTime) kioskTime.value = String(params.timeScale ?? 1);
  if (kioskTimeRead) kioskTimeRead.textContent = `${params.timeScale ?? 1}×`;
  if (kioskSeed) kioskSeed.value = String(params.seed ?? 1);
  if (kioskSeedRead) kioskSeedRead.textContent = String(params.seed ?? 1);
  if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
  if (kioskZoomOut) kioskZoomOut.disabled = stage.zoom <= stage.minZoom + 1e-6;
  if (kioskZoomIn) kioskZoomIn.disabled = stage.zoom >= stage.maxZoom - 1e-6;
}

let wakeSentinel = null;
let wakeBound = false;
async function keepAwake() {
  if (!navigator.wakeLock?.request) return;
  const request = async () => {
    try {
      wakeSentinel = await navigator.wakeLock.request("screen");
      wakeSentinel.addEventListener("release", () => {
        wakeSentinel = null;
      });
    } catch {
      // Denied until a gesture, or the page is hidden — retry below.
    }
  };
  await request();
  if (wakeBound) return;
  wakeBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && install) request();
  });
  document.addEventListener("pointerdown", request, { once: true });
}

kioskPauseBtn?.addEventListener("click", () => setRunning(!stage.running));
kioskResetBtn?.addEventListener("click", () => start(def.id, true));
kioskZoomIn?.addEventListener("click", () => {
  stage.zoomBy(1.25);
  syncKiosk();
});
kioskZoomOut?.addEventListener("click", () => {
  stage.zoomBy(1 / 1.25);
  syncKiosk();
});
kioskLookBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!params || params.look === btn.dataset.look) return;
    params.look = btn.dataset.look;
    changed({ key: "look" });
    syncKiosk();
  });
});
kioskTime?.addEventListener("input", () => {
  params.timeScale = Number(kioskTime.value);
  kioskTimeRead.textContent = `${params.timeScale}×`;
  changed({ key: "timeScale" });
});
kioskSeed?.addEventListener("input", () => {
  kioskSeedRead.textContent = kioskSeed.value;
});
kioskSeed?.addEventListener("change", () => {
  params.seed = Number(kioskSeed.value);
  changed({ key: "seed", rebuild: true });
});
if (install) keepAwake();

start(sceneFromHash());

// Handy from the browser console: scope.params, scope.stage
window.scope = {
  get params() {
    return params;
  },
  stage,
};
