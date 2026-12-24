// The microscope page: one stage, one scene at a time, a panel built from the scene's parameters.
// Open /scope/ (or /scope/#scene=colony). Kiosk: /scope/?install=1 (or #install=1).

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
const kioskDiameter = document.querySelector("#kiosk-diameter");
const kioskDiameterRead = document.querySelector("#kiosk-diameter-read");
const kioskX = document.querySelector("#kiosk-x");
const kioskXRead = document.querySelector("#kiosk-x-read");
const kioskY = document.querySelector("#kiosk-y");
const kioskYRead = document.querySelector("#kiosk-y-read");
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
const kioskStatsBtn = document.querySelector("#kiosk-stats");
const scopeAdminBtn = document.querySelector("#scope-admin");
const viewSwitch = document.querySelector(".view-switch");
const viewModeBtns = [...document.querySelectorAll("[data-view-mode]")];
const scopeHud = document.querySelector("#scope-hud");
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
  syncViewSwitch();
  syncKiosk();
  if (install) {
    setRunning(true);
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

const LEGEND_ZOOM = 3;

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
    const show = install && stage.zoom >= LEGEND_ZOOM && legend.length > 0;
    kioskLegend.hidden = !show;
    kioskLegend.replaceChildren(...(show ? items : []));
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
  if (kioskZoom) {
    kioskZoom.value = String(stage.zoom);
    if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
  }
  if (install) paintLegend();
};

function sceneFromHash() {
  return new URLSearchParams(location.hash.slice(1)).get("scene") ?? SCENES[0].id;
}

function setInstallMode(on) {
  const url = new URL(location.href);
  if (on) url.searchParams.set("install", "1");
  else url.searchParams.delete("install");
  location.assign(`${url.pathname}${url.search}${url.hash}`);
}

function syncViewSwitch() {
  const current = install ? "install" : "scope";
  viewSwitch?.querySelectorAll("a").forEach((link) => {
    const view = link.dataset.view;
    if (!view) {
      link.removeAttribute("aria-current");
      return;
    }
    if (view === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  viewModeBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.viewMode === current));
  });
}

function syncKiosk() {
  if (!params) return;
  kioskLookBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.look === params.look));
  });
  if (kioskTime) kioskTime.value = String(params.timeScale ?? 1);
  if (kioskTimeRead) kioskTimeRead.textContent = `${params.timeScale ?? 1}×`;
  if (kioskSeed) kioskSeed.value = String(params.seed ?? 1);
  if (kioskSeedRead) kioskSeedRead.textContent = String(params.seed ?? 1);
  if (kioskZoom) kioskZoom.value = String(stage.zoom);
  if (kioskZoomRead) kioskZoomRead.textContent = `${stage.zoom.toFixed(1)}×`;
  syncDiameter();
  syncOffsetControls();
}

const DISH_SCALE_DEFAULT = 70;

function dishScalePct() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--dish-scale").trim();
  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) return Math.round(n * 100);
  return DISH_SCALE_DEFAULT;
}

function setDishScale(pct) {
  const n = Math.min(100, Math.max(40, Number(pct) || DISH_SCALE_DEFAULT));
  document.documentElement.style.setProperty("--dish-scale", String(n / 100));
  if (kioskDiameter) kioskDiameter.value = String(n);
  if (kioskDiameterRead) kioskDiameterRead.textContent = `${n}%`;
  applyDishOffset(dishOffset.x, dishOffset.y, false);
  stage.resize();
}

function syncDiameter() {
  const n = dishScalePct();
  if (kioskDiameter) kioskDiameter.value = String(n);
  if (kioskDiameterRead) kioskDiameterRead.textContent = `${n}%`;
}

const OFFSET_KEY = "scope-kiosk-offset";
const dishOffset = { x: 0, y: 0 };

function formatOffset(n) {
  return n > 0 ? `+${n}` : String(n);
}

function viewportBox() {
  const main = document.querySelector("main");
  const box = main?.getBoundingClientRect();
  if (box && box.width > 0 && box.height > 0) return { w: box.width, h: box.height };
  return { w: window.innerWidth, h: window.innerHeight };
}

function maxDishOffset() {
  const { w, h } = viewportBox();
  const dish = document.querySelector("#view")?.getBoundingClientRect().width || 0;
  return {
    x: Math.max(0, Math.floor((w - dish) / 2)),
    y: Math.max(0, Math.floor((h - dish) / 2)),
  };
}

function clampDishOffset(x, y) {
  const max = maxDishOffset();
  return {
    x: Math.min(max.x, Math.max(-max.x, Math.round(Number(x) || 0))),
    y: Math.min(max.y, Math.max(-max.y, Math.round(Number(y) || 0))),
  };
}

function syncOffsetControls() {
  const max = maxDishOffset();
  if (kioskX) {
    kioskX.min = String(-max.x);
    kioskX.max = String(max.x);
    kioskX.value = String(dishOffset.x);
  }
  if (kioskY) {
    kioskY.min = String(-max.y);
    kioskY.max = String(max.y);
    kioskY.value = String(dishOffset.y);
  }
  if (kioskXRead) kioskXRead.textContent = formatOffset(dishOffset.x);
  if (kioskYRead) kioskYRead.textContent = formatOffset(dishOffset.y);
}

function applyDishOffset(x, y, persist = true) {
  const next = clampDishOffset(x, y);
  dishOffset.x = next.x;
  dishOffset.y = next.y;
  const root = document.documentElement;
  root.style.setProperty("--dish-x", `${next.x}px`);
  root.style.setProperty("--dish-y", `${next.y}px`);
  syncOffsetControls();
  if (persist) {
    try {
      localStorage.setItem(OFFSET_KEY, JSON.stringify(next));
    } catch {
      // Private mode can block storage; the sliders still work for this visit.
    }
  }
}

function loadDishOffset() {
  let x = 0;
  let y = 0;
  try {
    const raw = JSON.parse(localStorage.getItem(OFFSET_KEY) || "null");
    if (raw && typeof raw === "object") {
      x = raw.x;
      y = raw.y;
    }
  } catch {
    // Ignore a bad stored value and stay centred.
  }
  applyDishOffset(x, y, false);
}

function setAdmin(on) {
  if (!kioskAdmin) return;
  kioskAdmin.hidden = !on;
  kioskAdminHit?.setAttribute("aria-expanded", String(on));
}

function setStats(on) {
  if (scopeHud) scopeHud.hidden = !on;
  if (kioskStatsBtn) {
    kioskStatsBtn.setAttribute("aria-pressed", String(on));
    kioskStatsBtn.textContent = on ? "Hide stats" : "Show stats";
  }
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
    applyDishOffset(dishOffset.x, dishOffset.y, false);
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
  paintLegend();
});
kioskDiameter?.addEventListener("input", () => {
  setDishScale(kioskDiameter.value);
});
kioskX?.addEventListener("input", () => {
  applyDishOffset(kioskX.value, dishOffset.y);
  stage.resize();
});
kioskY?.addEventListener("input", () => {
  applyDishOffset(dishOffset.x, kioskY.value);
  stage.resize();
});
kioskAdminHit?.addEventListener("click", () => setAdmin(kioskAdmin?.hidden));
scopeAdminBtn?.addEventListener("click", () => setAdmin(kioskAdmin?.hidden));
kioskAdminDone?.addEventListener("click", () => setAdmin(false));
viewModeBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.viewMode === "install";
    if (next !== install) setInstallMode(next);
  });
});
kioskStatsBtn?.addEventListener("click", () => setStats(scopeHud?.hidden));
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
bindFullscreen();
if (install) {
  keepAwake();
  bindVisualViewport();
  loadDishOffset();
}
syncViewSwitch();

start(sceneFromHash());

// Handy from the browser console: scope.params, scope.stage
window.scope = {
  get params() {
    return params;
  },
  stage,
};
