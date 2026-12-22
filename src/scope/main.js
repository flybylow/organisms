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
const kioskZoom = document.querySelector("#kiosk-zoom");
const kioskZoomRead = document.querySelector("#kiosk-zoom-read");
const kioskTime = document.querySelector("#kiosk-time");
const kioskTimeRead = document.querySelector("#kiosk-time-read");
const kioskLegend = document.querySelector("#kiosk-legend");
const scopeTitle = document.querySelector("#scope-title");
const statTotal = document.querySelector("#stat-total");
const statRun = document.querySelector("#stat-run");
const statStill = document.querySelector("#stat-still");
const statAge = document.querySelector("#stat-age");
const statIron = document.querySelector("#stat-iron");
const kioskSeed = document.querySelector("#kiosk-seed");
const kioskSeedRead = document.querySelector("#kiosk-seed-read");
const kioskClock = document.querySelector("#kiosk-clock");
const kioskPhase = document.querySelector("#kiosk-phase");
const kioskAdmin = document.querySelector("#kiosk-admin");
const kioskAdminHit = document.querySelector("#kiosk-admin-hit");
const kioskAdminDone = document.querySelector("#kiosk-admin-done");
const kioskLookBtns = [...document.querySelectorAll("[data-look]")];
const kioskFs = document.querySelector("#kiosk-fs");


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
  if (!keepParams || def !== next) {
    params = defaultsOf(next.params);
    if (install) {
      params.look = "wild";
      params.showStates = true;
    }
  }
  def = next;
  sceneSelect.value = def.id;
  subtitleEl.textContent = def.subtitle;
  if (scopeTitle) scopeTitle.textContent = def.title;
  aboutEl.textContent = def.about;
  stage.setDish(def.dishRadius);
  const look = lookOf(params);
  stage.setBackground(look.background);
  document.documentElement.style.setProperty("--ink", look.ink);
  stage.timeScale = params.timeScale ?? 1;
  stage.resetClock();
  scene = def.create({ stage, params, rng: createRng(params.seed ?? 1), look, story: install });
  stage.onStep = (dt) => scene.step(dt);
  stage.onFrame = frame;
  buildPanel(controlsEl, def.params, params, changed);
  scene.draw();
  if (install) {
    setRunning(true);
    syncKiosk();
    paintLegend();
    fillScopeCard(scene.stats());
    tickCycle();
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
  if (install) tickCycle();
  updateScale();
  if (--statsClock <= 0) {
    statsClock = 10;
    const rows = scene.stats().map(([k, v]) => {
      const row = document.createElement("div");
      const a = document.createElement("span");
      const b = document.createElement("b");
      a.textContent = k;
      b.textContent = v;
      row.append(a, b);
      return row;
    });
    statsEl.replaceChildren(...rows);
    paintLegend();
    fillScopeCard(scene.stats());
  }
}

function updateScale() {
  const ppu = stage.pixelsPerUm();
  const options = [1, 2, 5, 10, 20, 50, 100];
  const um = options.find((u) => u * ppu >= 60) ?? 100;
  scaleBar.style.width = `${um * ppu}px`;
  scaleLabel.textContent = `${um} µm`;
}

function paintLegend() {
  const legend = scene.legend?.() ?? [];
  const items = legend.map(([c, label]) => {
    const item = document.createElement("span");
    const sw = document.createElement("i");
    sw.style.background = c;
    item.append(sw, label);
    return item;
  });
  legendEl.hidden = legend.length === 0;
  legendEl.replaceChildren(...items.map((item) => item.cloneNode(true)));
  if (kioskLegend) {
    kioskLegend.hidden = legend.length === 0;
    kioskLegend.replaceChildren(...items);
  }
}

function tickCycle() {
  if (!install || !kioskPhase) return;
  const label = scene.phase?.();
  if (label) kioskPhase.textContent = label;
  const d = scene.debug?.();
  if (d) {
    kioskPhase.dataset.beat = d.beat ?? "";
    kioskPhase.dataset.live = String(d.live ?? "");
  }
}

function fillScopeCard(rows) {
  if (!statRun) return;
  const s = Object.fromEntries(rows);
  const n = (v) => {
    const x = parseFloat(String(v ?? "").replace(/[^\d.]/g, ""));
    return Number.isFinite(x) ? x : 0;
  };
  const fig = (v, w) => String(Math.round(v)).padStart(w, "\u2007");
  const run = n(s.Running) + n(s.Reversing);
  const still = n(s.Still);
  statTotal.textContent = fig(n(s.Live) || run + still, 3);
  statRun.textContent = fig(run, 3);
  statStill.textContent = fig(still, 3);
  statAge.textContent = n(s["Avg age"]).toFixed(1);
  statIron.textContent = fig(n(s["Iron left"]), 3);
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
stage.onView = () => {
  if (!kioskZoom) return;
  kioskZoom.value = String(stage.zoom);
  if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
};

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
  if (kioskZoom) kioskZoom.value = String(stage.zoom);
  if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
}

function setAdmin(on) {
  if (!kioskAdmin) return;
  kioskAdmin.hidden = !on;
  kioskAdminHit?.setAttribute("aria-expanded", String(on));
}

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function syncFsClass() {
  const on = isFullscreen();
  document.documentElement.classList.toggle("fs", on);
  if (kioskFs) kioskFs.textContent = on ? "Exit" : "Full screen";
}

async function enterFullscreen() {
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch {
    // Browser blocked it (needs a gesture, or iOS Safari).
  }
  try {
    await screen.orientation?.lock("landscape");
  } catch {
    // Not supported, or already landscape.
  }
  syncFsClass();
  keepAwake();
}

async function exitFullscreen() {
  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch {
    // Already out.
  }
  syncFsClass();
}

function bindFullscreen() {
  kioskFs?.addEventListener("click", () => {
    if (isFullscreen()) exitFullscreen();
    else enterFullscreen();
  });
  document.addEventListener("fullscreenchange", syncFsClass);
  document.addEventListener("webkitfullscreenchange", syncFsClass);
  syncFsClass();
}

function bindVisualViewport() {
  const vv = window.visualViewport;
  const apply = () => {
    const root = document.documentElement;
    if (isFullscreen() || !vv) {
      root.style.setProperty("--vv-x", "0px");
      root.style.setProperty("--vv-y", "0px");
      root.style.setProperty("--vv-w", "100dvw");
      root.style.setProperty("--vv-h", "100dvh");
    } else {
      root.style.setProperty("--vv-x", `${Math.round(vv.offsetLeft)}px`);
      root.style.setProperty("--vv-y", `${Math.round(vv.offsetTop)}px`);
      root.style.setProperty("--vv-w", `${Math.round(vv.width)}px`);
      root.style.setProperty("--vv-h", `${Math.round(vv.height)}px`);
    }
    stage.resize();
  };
  apply();
  vv?.addEventListener("resize", apply);
  vv?.addEventListener("scroll", apply);
  window.addEventListener("resize", apply);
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
kioskZoom?.addEventListener("input", () => {
  stage.setZoom(Number(kioskZoom.value));
  if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
});
kioskAdminHit?.addEventListener("click", () => setAdmin(kioskAdmin?.hidden));
kioskAdminDone?.addEventListener("click", () => setAdmin(false));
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
if (install) {
  keepAwake();
  bindFullscreen();
  bindVisualViewport();
}

start(sceneFromHash());

// Handy from the browser console: scope.params, scope.stage
window.scope = {
  get params() {
    return params;
  },
  stage,
};
