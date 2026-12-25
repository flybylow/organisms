import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import catalog from "./chapters.json";
import {
  initMediaTray,
  updateMediaTray,
  closeMediaOverlay,
  isMediaOverlayOpen,
  tryOpenRefFromHash,
} from "./media-tray.js";
import { fillPartShot } from "./part-thumbs.js";
import {
  COLONY_UM,
  HANDOFF_UM,
  colonyFieldUm,
  colonyHandoffZoom,
  colonyOn,
  colonyPixelsPerUm,
  colonyZoom,
  hideColony,
  showColony,
  startColonyTour,
  startInstallColony,
  stopColonyTour,
  zoomColony,
} from "./install-colony.js";

const ANGSTROM_PER_NM = 10;
const ANGSTROM_PER_UM = 10_000;
// Typical head-hair width used for the comparison. Real hairs are often 50–100 μm.
const HAIR_DIAMETER_UM = 70;
const HAIR_DIAMETER_A = HAIR_DIAMETER_UM * ANGSTROM_PER_UM;

const canvas = document.querySelector("#view");
const hairEl = document.querySelector("#hair");
const hairUnitEl = document.querySelector("#hair-unit");
const hairPanel = document.querySelector("#hair-panel");
const markerLabel = document.querySelector("#marker-label");
const modelCount = document.querySelector("#model-count");
const scaleEl = document.querySelector("#scale");
const scaleBar = document.querySelector("#scale-bar");
const scaleLabel = document.querySelector("#scale-label");
const hairLink = document.querySelector("#hair-link");
const hairLinkLabel = document.querySelector("#hair-link-label");
const markerEl = document.querySelector("#marker");
const hairLabel = document.querySelector("#hair-label");
const zoomIn = document.querySelector("#zoom-in");
const zoomOut = document.querySelector("#zoom-out");
const installId = document.querySelector("#install-id");
const installKind = document.querySelector("#install-kind");
const installName = document.querySelector("#install-name");
const titleEl = document.querySelector("#model-title");
const organismEl = document.querySelector("#organism");
const moreCopy = document.querySelector("#more-copy");
const moreName = document.querySelector("#more-name");
const moreColour = document.querySelector("#more-colour");
const moreSource = document.querySelector("#more-source");
const chapterOrganismEl = document.querySelector("#chapter-organism");
const prevModel = document.querySelector("#prev-model");
const nextModel = document.querySelector("#next-model");
const scaleNoteEl = document.querySelector("#scale-note");
const factSizeEl = document.querySelector("#fact-size");
const colourNoteEl = document.querySelector("#colour-note");
const colourSwatch = document.querySelector("#colour-swatch");
const titleColourCover = document.querySelector("#title-colour-cover");
const titlePartsEl = document.querySelector("#title-parts");
const partMarksEl = document.querySelector("#part-marks");
const partLinesEl = document.querySelector("#part-lines");
const chapterTrigger = document.querySelector("#chapter-jump-trigger");
const chapterCurrent = document.querySelector("#chapter-jump-current");
const chapterMenu = document.querySelector("#chapter-jump-menu");
const partsEl = document.querySelector("#parts");
const partsCardsEl = document.querySelector("#parts-cards");
const scaleLadderEl = document.querySelector("#scale-ladder");
const zoomTimesEl = document.querySelector("#zoom-times");
const zoomCaptionEl = document.querySelector("#zoom-caption");
const viewerAdmin = document.querySelector("#viewer-admin");
const viewerAdminHit = document.querySelector("#viewer-admin-hit");
const viewerAdminDone = document.querySelector("#viewer-admin-done");
const viewerMoreHit = document.querySelector("#viewer-more-hit");
let partMarks = [];
const sizeUmByUrl = new Map();
let zoomCrossing = false;
let loadFit = "start";
let tourOn = false;
let zoomQuietUntil = 0;
let carryDistance = 0;
let viewReady = false;
let handoffPending = false;
let arriveScaleFrom = 1;
let leavingFadeStart = 0;
let chapterHop = false;

const CHAPTER_HAIR_HOLD_MS = 520;
const CHAPTER_ZOOM_MIN_MS = 160;
const CHAPTER_ZOOM_MAX_MS = 320;

function isInstall() {
  const search = new URLSearchParams(location.search).get("install");
  if (search !== null) return search === "1";
  return new URLSearchParams(location.hash.replace(/^#/, "")).get("install") === "1";
}

const install = isInstall();
if (install) {
  document.documentElement.classList.add("install");
  tourOn = true;
  document.querySelectorAll(".view-switch a").forEach((link) => {
    if (link.getAttribute("href") === "/?install=1") link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function holdStill() {
  zoomQuietUntil = performance.now() + 900;
  spinAmount = 0;
}

function stopTour() {
  tourOn = false;
  stopColonyTour();
}

const CHAPTERS = catalog.chapters;
const MODELS = CHAPTERS.flatMap((chapter, chapterIndex) =>
  chapter.steps.map((step, stepIndex) => ({
    ...step,
    chapterId: chapter.id,
    chapterIndex,
    stepIndex,
    chapterTitle: chapter.title,
    chapterSteps: chapter.steps.length,
    cellUm: chapter.cellUm,
  })),
);

const CHAPTER_STARTS = CHAPTERS.map((chapter, chapterIndex) =>
  MODELS.findIndex((model) => model.chapterIndex === chapterIndex && model.stepIndex === 0),
);

const ORGANISMS = CHAPTERS.filter((chapter) => chapter.id !== "also");

function chapterLabel(chapter) {
  return chapter.id === "also" ? "Also in the viewer" : chapter.title;
}

function organismIndexOf(model) {
  return ORGANISMS.findIndex((chapter) => chapter.id === model.chapterId);
}

function knownSizeUm(model) {
  if (model.typicalLongestUm) return model.typicalLongestUm;
  return sizeUmByUrl.get(model.url) ?? null;
}

function formatLadderSize(um) {
  if (!(um > 0)) return "…";
  if (um >= 1) return `~${um >= 10 ? um.toFixed(0) : um.toFixed(1)} µm`;
  const nm = um * 1000;
  return `~${nm < 10 ? nm.toFixed(1) : Math.round(nm)} nm`;
}

function zeroUm() {
  return install ? COLONY_UM : HAIR_DIAMETER_UM;
}

function formatLadderTimes(um) {
  if (!(um > 0)) return "";
  const times = zeroUm() / um;
  if (times < 1) {
    const wider = 1 / times;
    const shown = wider >= 10 ? Math.round(wider) : wider.toFixed(1);
    return install ? `${shown}×` : `${shown}× hair`;
  }
  if (times < 1.5) return install ? "1×" : "hair";
  const shown = times >= 10 ? Math.round(times) : times.toFixed(1);
  return `${shown}×`;
}

function objectUm() {
  return modelLongestA / ANGSTROM_PER_UM;
}

function biggerThanHair(um = objectUm()) {
  return um > HAIR_DIAMETER_UM;
}

function hairIsStart() {
  const whole = chapterLadder()[0];
  const um = whole?.sizeUm ?? (whole?.index === modelIndex ? objectUm() : null);
  if (um == null) return !biggerThanHair();
  return !biggerThanHair(um);
}

function framedClose() {
  if (viewMode === "hair") return camera.position.length() <= hairCloseDistance * 1.08;
  return camera.position.length() <= minDistance * 1.08;
}

function canPassThrough() {
  const ladder = chapterLadder();
  const here = rungHere();
  return viewMode === "hair" && here >= 0 && here < ladder.length - 1;
}

function pastHairDistance() {
  const pass = rungHere() <= 0 ? 0.12 : 0.32;
  return Math.max(minDistance, hairCloseDistance * pass);
}

function partArriveDistance() {
  return hairCloseDistance * 3.1;
}

function framedPast() {
  if (!canPassThrough()) return framedClose();
  return camera.position.length() <= pastHairDistance() * 1.06;
}

function framedFar() {
  if (viewMode === "hair") return camera.position.length() >= hairFrameDistance * 0.98;
  return camera.position.length() >= maxDistance * 0.92;
}

function rungHere() {
  return chapterLadder().findIndex((entry) => entry.index === modelIndex);
}

function atMinimumZoom() {
  if (install) return colonyOn() && colonyZoom() <= 1.02;
  return hairIsStart() && viewMode === "hair" && rungHere() <= 0 && framedFar();
}

function atMaximumZoom() {
  const ladder = chapterLadder();
  return rungHere() === ladder.length - 1 && framedClose();
}

function showingHairDiameter() {
  if (install || colonyOn()) return false;
  if (viewMode !== "hair" || !hairIsStart() || rungHere() > 0 || framedClose()) return false;
  const hairPx = HAIR_DIAMETER_A / worldPerPixel();
  const span = Math.min(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  return hairPx <= span * 1.2;
}

function sizeFarDistance() {
  const ladder = chapterLadder();
  const here = rungHere();
  if (here <= 0) return hairFrameDistance;
  const prevUm = ladder[here - 1]?.sizeUm;
  const curUm = ladder[here]?.sizeUm ?? objectUm();
  if (prevUm > 0 && curUm > 0 && hairCloseDistance > 0) return hairCloseDistance * (prevUm / curUm);
  return carryDistance > hairCloseDistance ? carryDistance : hairFrameDistance;
}

function chapterLadder(model = currentModel) {
  const chapterModels = MODELS.filter((entry) => entry.chapterIndex === model.chapterIndex);
  const whole = chapterModels.find((entry) => entry.stepIndex === 0) ?? chapterModels[0];
  const rest = chapterModels
    .filter((entry) => entry !== whole)
    .slice()
    .sort((a, b) => {
      const sizeA = knownSizeUm(a);
      const sizeB = knownSizeUm(b);
      if (sizeA == null && sizeB == null) return a.stepIndex - b.stepIndex;
      if (sizeA == null) return 1;
      if (sizeB == null) return -1;
      return sizeB - sizeA;
    });
  return [whole, ...rest].map((entry) => ({
    model: entry,
    index: MODELS.indexOf(entry),
    sizeUm: knownSizeUm(entry),
  }));
}

function partsOf(model) {
  const ladder = chapterLadder(model);
  if (ladder.length <= 1) return [];
  return ladder.map((entry) => entry.model);
}

function measureLongestA(root, model) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (model.units === "micrometre") return Math.max(size.x, size.y, size.z) * ANGSTROM_PER_UM;
  if (model.typicalLongestUm) return model.typicalLongestUm * ANGSTROM_PER_UM;
  return Math.max(size.x, size.y, size.z);
}

function prefetchChapterSizes() {
  const chapterIndex = currentModel.chapterIndex;
  for (const model of MODELS) {
    if (model.chapterIndex !== chapterIndex || knownSizeUm(model) != null) continue;
    loader.load(model.url, (gltf) => {
      sizeUmByUrl.set(model.url, measureLongestA(gltf.scene, model) / ANGSTROM_PER_UM);
      if (currentModel.chapterIndex === chapterIndex) {
        updatePartsNav();
        updateScaleLadder();
      }
    });
  }
}

function updateScaleLadder() {
  if (!scaleLadderEl) return;
  const rows = [];
  const hair = document.createElement("li");
  const hairBtn = document.createElement("button");
  hairBtn.type = "button";
  hairBtn.dataset.rung = "hair";
  const hairStart = hairIsStart();
  const onColony = install && colonyOn();
  const onHair = !onColony && hairIsStart() && viewMode === "hair" && rungHere() <= 0 && !framedClose();
  if (install) {
    const colony = document.createElement("li");
    const colonyBtn = document.createElement("button");
    colonyBtn.type = "button";
    colonyBtn.dataset.rung = "colony";
    colonyBtn.setAttribute("aria-current", onColony ? "true" : "false");
    colonyBtn.innerHTML = `<span class="scale-name">Colony</span><span class="scale-size">~${COLONY_UM} µm</span><span class="scale-times">0 · start</span>`;
    colonyBtn.addEventListener("click", () => {
      stopAutoZoom();
      stopTour();
      showColony(1);
      updateInstallId();
      updateScaleLadder();
      updateZoomRead();
      updateColonyScale();
    });
    colony.append(colonyBtn);
    rows.push(colony);
    for (const chapter of ORGANISMS) {
      const chapterIndex = CHAPTERS.indexOf(chapter);
      const startIndex = CHAPTER_STARTS[chapterIndex];
      if (startIndex < 0) continue;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.modelIndex = String(startIndex);
      const onWhole = !onColony && startIndex === modelIndex && currentModel.stepIndex === 0;
      button.setAttribute("aria-current", onWhole ? "true" : "false");
      button.innerHTML = `<span class="scale-name">${chapter.title}</span><span class="scale-size">${formatLadderSize(knownSizeUm(MODELS[startIndex]))}</span><span class="scale-times">${onWhole ? "start" : ""}</span>`;
      button.addEventListener("click", () => zoomIntoModel(startIndex));
      item.append(button);
      rows.push(item);
    }
    for (const rung of chapterLadder()) {
      if (rung.model.stepIndex === 0) continue;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.modelIndex = String(rung.index);
      const current = !onColony && rung.index === modelIndex;
      button.setAttribute("aria-current", current ? "true" : "false");
      button.innerHTML = `<span class="scale-name">${rung.model.title}</span><span class="scale-size">${formatLadderSize(rung.sizeUm)}</span><span class="scale-times">${formatLadderTimes(rung.sizeUm)}</span>`;
      button.addEventListener("click", () => zoomIntoModel(rung.index));
      item.append(button);
      rows.push(item);
    }
    scaleLadderEl.replaceChildren(...rows);
    return;
  } else {
    hairBtn.setAttribute("aria-current", onHair ? "true" : "false");
    hairBtn.innerHTML = `<span class="scale-name">a hair</span><span class="scale-size">human hair diameter</span><span class="scale-times">${hairStart ? "0 · start" : "0"}</span>`;
    hairBtn.addEventListener("click", () => {
      stopAutoZoom();
      stopTour();
      hideColony();
      setView("hair", "hair");
      updateInstallId();
      updateScaleLadder();
      updateZoomRead();
    });
    hair.append(hairBtn);
    rows.push(hair);
  }
  for (const rung of chapterLadder()) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.modelIndex = String(rung.index);
    const current = !onColony && rung.index === modelIndex && !onHair;
    const startMark = !hairStart && rung.model.stepIndex === 0 ? "start" : formatLadderTimes(rung.sizeUm);
    button.setAttribute("aria-current", current ? "true" : "false");
    button.innerHTML = `<span class="scale-name">${rung.model.title}</span><span class="scale-size">${formatLadderSize(rung.sizeUm)}</span><span class="scale-times">${startMark}</span>`;
    button.addEventListener("click", () => zoomIntoModel(rung.index));
    item.append(button);
    rows.push(item);
  }
  scaleLadderEl.replaceChildren(...rows);
}

function showOrganism(delta) {
  stopAutoZoom();
  stopColonyTour();
  const here = organismIndexOf(currentModel);
  const from = here < 0 ? 0 : here;
  const next = ORGANISMS[(from + delta + ORGANISMS.length) % ORGANISMS.length];
  const start = CHAPTER_STARTS[CHAPTERS.indexOf(next)];
  if (start >= 0) showModel(start, { fit: "start", hop: true });
}

for (const [chapterIndex, chapter] of CHAPTERS.entries()) {
  const item = document.createElement("li");
  item.role = "option";
  item.dataset.modelIndex = String(CHAPTER_STARTS[chapterIndex]);
  item.textContent = chapterLabel(chapter);
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    closeChapterMenu();
    const target = Number(item.dataset.modelIndex);
    if (Number.isFinite(target) && target >= 0) {
      stopAutoZoom();
      stopColonyTour();
      showModel(target, { fit: "start", hop: true });
    }
  });
  chapterMenu.append(item);
}

function closeChapterMenu() {
  chapterMenu.hidden = true;
  chapterTrigger.setAttribute("aria-expanded", "false");
}

function openChapterMenu() {
  chapterMenu.hidden = false;
  chapterTrigger.setAttribute("aria-expanded", "true");
}

chapterTrigger.addEventListener("click", (event) => {
  event.stopPropagation();
  if (chapterMenu.hidden) openChapterMenu();
  else closeChapterMenu();
});

chapterMenu.addEventListener("click", (event) => event.stopPropagation());

document.addEventListener("click", () => closeChapterMenu());

function updateChapterJump() {
  const chapter = CHAPTERS[currentModel.chapterIndex];
  chapterCurrent.textContent = chapterLabel(chapter);
  for (const item of chapterMenu.children) {
    const selected = Number(item.dataset.modelIndex) === CHAPTER_STARTS[currentModel.chapterIndex];
    item.setAttribute("aria-selected", selected ? "true" : "false");
  }
}

function paintColourCover() {
  const tone = toneOf(currentModel);
  colourSwatch?.style.setProperty("--fact-tone", tone);
  titleColourCover?.style.setProperty("--fact-tone", tone);
}

function updatePartsNav() {
  const parts = partsOf(currentModel);
  const hide = parts.length === 0;
  partsEl.hidden = hide;
  if (titlePartsEl) titlePartsEl.hidden = hide;
  if (!parts.length) {
    partsCardsEl.replaceChildren();
    return;
  }
  partsCardsEl.replaceChildren();
  for (const part of parts) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "part-card";
    card.setAttribute("aria-current", part.stepIndex === currentModel.stepIndex ? "true" : "false");
    const shot = document.createElement("span");
    shot.className = "part-card-shot";
    shot.style.setProperty("--part-tone", part.color || "rgba(228, 196, 138, 0.45)");
    fillPartShot(shot, part);
    const label = document.createElement("span");
    label.className = "part-card-label";
    label.textContent = part.title;
    card.append(shot, label);
    card.addEventListener("click", () => zoomIntoModel(MODELS.indexOf(part)));
    partsCardsEl.append(card);
  }
}

initMediaTray();

function setViewerAdmin(open, { focusMore = false } = {}) {
  if (!viewerAdmin) return;
  viewerAdmin.hidden = !open;
  viewerAdminHit?.setAttribute("aria-expanded", String(open));
  if (open && focusMore) {
    const more = viewerAdmin.querySelector(".more");
    if (more instanceof HTMLDetailsElement) more.open = true;
    more?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

viewerAdminHit?.addEventListener("click", () => setViewerAdmin(Boolean(viewerAdmin?.hidden)));
viewerMoreHit?.addEventListener("click", () => setViewerAdmin(true, { focusMore: true }));
viewerAdminDone?.addEventListener("click", () => setViewerAdmin(false));

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!chapterMenu.hidden) {
    closeChapterMenu();
    event.preventDefault();
    return;
  }
  if (viewerAdmin && !viewerAdmin.hidden) {
    setViewerAdmin(false);
    event.preventDefault();
    return;
  }
  if (isMediaOverlayOpen()) {
    closeMediaOverlay();
    event.preventDefault();
  }
});

function updateInstallId() {
  if (!installId) return;
  installId.hidden = !install;
  if (!install) return;
  if (colonyOn()) {
    installKind.textContent = "colony";
    installName.textContent = "Shewanella";
    return;
  }
  installKind.textContent = currentModel.subject;
  installName.textContent = currentModel.title;
}

function updateTitleHeader() {
  const chapter = CHAPTERS[currentModel.chapterIndex];
  updateChapterJump();
  const org = organismIndexOf(currentModel);
  modelCount.textContent = org < 0 ? "" : `${org + 1} / ${ORGANISMS.length}`;
  chapterOrganismEl.innerHTML = "Specimen view.<br />Hand dial or hand zoom.";
  chapterOrganismEl.hidden = false;
  chapterOrganismEl.style.fontStyle = "normal";
  const redundantTitle =
    currentModel.viewType === "WHOLE CELL" || currentModel.title === chapter.title;
  titleEl.hidden = redundantTitle;
  if (!redundantTitle) titleEl.textContent = currentModel.title;
  const proxyOrganism = currentModel.organism !== chapter.organism;
  organismEl.hidden = !proxyOrganism;
  if (proxyOrganism) organismEl.innerHTML = `<em>${currentModel.organism}</em>`;
  closeChapterMenu();
  updatePartsNav();
  updateScaleLadder();
  updateInstallId();
}

let modelIndex = 0;
let currentModel = MODELS[0];

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#12100e");

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
camera.position.set(28, 16, 42);
camera.lookAt(0, 0, 0);

// Lights stay in the scene. Dragging turns the protein, not the camera or the lights.
scene.add(new THREE.HemisphereLight("#f4efe4", "#3a2a22", 1.15));

const key = new THREE.DirectionalLight("#fff6e8", 2.1);
key.position.set(24, 32, 18);
scene.add(key);

const fill = new THREE.DirectionalLight("#9eb4c8", 0.7);
fill.position.set(-22, 8, -16);
scene.add(fill);

const rim = new THREE.DirectionalLight("#f0d2a0", 0.85);
rim.position.set(-8, 18, 28);
scene.add(rim);

const material = new THREE.MeshStandardMaterial({
  color: "#a33d3a",
  roughness: 0.42,
  metalness: 0.04,
});

const protein = new THREE.Group();
scene.add(protein);

const leaving = new THREE.Group();
leaving.visible = false;
scene.add(leaving);

const hairRing = new THREE.Mesh(
  new THREE.TorusGeometry(HAIR_DIAMETER_A / 2, 1400, 32, 256),
  new THREE.MeshBasicMaterial({ color: "#e4c48a" }),
);
hairRing.visible = false;
scene.add(hairRing);

const hairGuides = new THREE.Group();
hairGuides.visible = false;
scene.add(hairGuides);

function dotTexture() {
  const dot = document.createElement("canvas");
  dot.width = 32;
  dot.height = 32;
  const context = dot.getContext("2d");
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(16, 16, 12, 0, Math.PI * 2);
  context.fill();
  return new THREE.CanvasTexture(dot);
}

const guideMaterial = new THREE.PointsMaterial({
  color: "#8f8a82",
  size: 3.2,
  map: dotTexture(),
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  sizeAttenuation: false,
});

for (const radiusUm of [20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002]) {
  const radius = radiusUm * ANGSTROM_PER_UM;
  const positions = [];
  const count = 72;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const ring = new THREE.Points(geometry, guideMaterial);
  ring.renderOrder = -1;
  hairGuides.add(ring);
}

let modelRadius = 16;
let modelLongestA = 31.4;
let modelSize = new THREE.Vector3(32, 32, 32);
let viewMode = "full";
let minDistance = 8;
let maxDistance = 120;
let hairFrameDistance = 1;
let hairCloseDistance = 1;
let dragging = false;
let lastX = 0;
let lastY = 0;
let autoZoom = null;
// One slow turn about every 52 seconds. Dragging pauses it; it eases back after release.
const SPIN_RAD_PER_SEC = (Math.PI * 2) / 52;
const SPIN_RESUME_MS = 700;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let lastSpinAt = 0;
let spinResumeAt = 0;
let spinAmount = reduceMotion.matches ? 0 : 1;

function resize() {
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  updateScaleBar();
  updateMarker();
  updateHairChrome();
}

function frameDistance(radius, margin) {
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const fitHeight = radius / Math.sin(fov / 2);
  const fitWidth = fitHeight / camera.aspect;
  return Math.max(fitHeight, fitWidth) * margin;
}

function boxCorners(size) {
  const half = size.clone().multiplyScalar(0.5);
  const corners = [];
  for (const x of [-half.x, half.x]) {
    for (const y of [-half.y, half.y]) {
      for (const z of [-half.z, half.z]) corners.push(new THREE.Vector3(x, y, z));
    }
  }
  return corners;
}

function boxFits(distance, direction, pad) {
  camera.position.copy(direction).multiplyScalar(distance);
  camera.lookAt(0, 0, 0);
  camera.near = Math.max(0.05, distance / 500);
  camera.far = Math.max(400, distance * 20);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const limit = 1 - pad;
  return boxCorners(modelSize).every((corner) => {
    const point = corner.applyQuaternion(protein.quaternion).project(camera);
    return Math.abs(point.x) <= limit && Math.abs(point.y) <= limit && point.z < 1;
  });
}

function distanceToFitBox(direction, start, pad) {
  let far = start;
  while (!boxFits(far, direction, pad) && far < 1_000_000) far *= 1.15;
  let near = far;
  while (near > minDistance && boxFits(Math.max(minDistance, near / 1.15), direction, pad)) {
    near = Math.max(minDistance, near / 1.15);
    if (near === minDistance) break;
  }
  let low = Math.max(minDistance, near / 1.15);
  let high = near;
  if (!boxFits(high, direction, pad)) {
    low = near;
    high = far;
  }
  for (let i = 0; i < 18; i += 1) {
    const mid = (low + high) / 2;
    if (boxFits(mid, direction, pad)) high = mid;
    else low = mid;
  }
  return high;
}

function syncClip() {
  const distance = camera.position.length();
  camera.near = Math.max(0.05, distance / 500);
  camera.far = Math.max(400, distance * 20);
  camera.updateProjectionMatrix();
}

function stopAutoZoom() {
  autoZoom = null;
  if (arriveScaleFrom !== 1) {
    protein.scale.setScalar(1);
    arriveScaleFrom = 1;
  }
}

function beginArriveScale() {
  const pixels = (Math.max(modelRadius, 1) * 2) / Math.max(worldPerPixel(), 1e-6);
  const span = Math.min(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  arriveScaleFrom = pixels > 1 ? THREE.MathUtils.clamp((span * 0.16) / pixels, 1, 48) : 1;
  protein.scale.setScalar(arriveScaleFrom);
}

function updateArriveScale() {
  if (arriveScaleFrom <= 1.001) return;
  if (loadFit !== "arrive" || !autoZoom) {
    protein.scale.setScalar(1);
    arriveScaleFrom = 1;
    return;
  }
  const span = Math.log(autoZoom.from) - Math.log(autoZoom.to);
  const t = span > 0
    ? (Math.log(autoZoom.from) - Math.log(Math.max(camera.position.length(), 1e-6))) / span
    : 1;
  const u = THREE.MathUtils.clamp(t, 0, 1);
  const eased = u * u * (3 - 2 * u);
  protein.scale.setScalar(THREE.MathUtils.lerp(arriveScaleFrom, 1, eased));
}

function clearLeaving() {
  while (leaving.children.length) leaving.remove(leaving.children[0]);
  leaving.visible = false;
  leaving.scale.setScalar(1);
  protein.scale.setScalar(1);
  handoffPending = false;
  leavingFadeStart = 0;
}

function fadeLeaving(opacity) {
  leaving.traverse((child) => {
    if (!child.isMesh) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.transparent = true;
      mat.opacity = opacity;
      mat.depthWrite = opacity > 0.92;
    }
  });
}

function updateLeavingFade() {
  if (!leaving.visible || loadFit !== "arrive" || handoffPending) return;
  if (!leavingFadeStart) leavingFadeStart = performance.now();
  const fade = THREE.MathUtils.clamp((performance.now() - leavingFadeStart) / 160, 0, 1);
  const eased = fade * fade * (3 - 2 * fade);
  fadeLeaving(1 - eased);
  if (fade >= 1) leaving.visible = false;
}

function stashLeaving() {
  clearLeaving();
  leaving.quaternion.copy(protein.quaternion);
  leaving.position.set(0, 0, 0);
  protein.position.set(0, 0, 0);
  while (protein.children.length) leaving.add(protein.children[0]);
  leaving.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.material = Array.isArray(child.material)
      ? child.material.map((mat) => mat.clone())
      : child.material.clone();
    child.renderOrder = -1;
  });
  leaving.visible = leaving.children.length > 0;
  handoffPending = leaving.visible;
  leavingFadeStart = 0;
  fadeLeaving(1);
}

function maybeClearLeaving() {
  if (handoffPending || !leaving.children.length) return;
  if (loadFit === "arrive") {
    if (framedClose() && !autoZoom) clearLeaving();
    return;
  }
  if (loadFit === "back" || loadFit === "close") clearLeaving();
}

function closeHairDistance() {
  const position = camera.position.clone();
  const quaternion = camera.quaternion.clone();
  const near = camera.near;
  const far = camera.far;
  const direction = position.clone().normalize();
  const start = frameDistance(Math.max(modelRadius, 1), 0.9);
  const distance = Math.max(minDistance, distanceToFitBox(direction, start, 0.05));
  camera.position.copy(position);
  camera.quaternion.copy(quaternion);
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return distance;
}

function wholeTimes() {
  const wholeUm = chapterLadder()[0]?.sizeUm ?? currentModel.cellUm ?? objectUm();
  if (!(wholeUm > 0)) return 1;
  return zeroUm() / wholeUm;
}

function rungTimes(rung) {
  const um = rung?.sizeUm ?? (rung?.index === modelIndex ? objectUm() : null);
  if (!(um > 0)) return wholeTimes();
  return zeroUm() / um;
}

function currentTimes() {
  const ladder = chapterLadder();
  const here = ladder.findIndex((entry) => entry.index === modelIndex);
  const closeTimes = here <= 0 ? wholeTimes() : rungTimes(ladder[here]);
  const farTimes = here <= 0 ? (install ? zeroUm() / HANDOFF_UM : 0) : rungTimes(ladder[here - 1]);
  if (viewMode !== "hair") return closeTimes;
  const distance = camera.position.length();
  const span = Math.log(hairFrameDistance) - Math.log(hairCloseDistance);
  if (!(span > 0) || !(distance > 0)) return farTimes;
  const t = THREE.MathUtils.clamp((Math.log(hairFrameDistance) - Math.log(distance)) / span, 0, 1);
  return farTimes + (closeTimes - farTimes) * t;
}

function formatTimes(times) {
  if (times < 0.5) return "0";
  if (times < 10) return times.toFixed(1).replace(/\.0$/, "");
  return String(Math.round(times));
}

function updateColonyScale() {
  if (!colonyOn() || !scaleBar || !scaleLabel) return;
  const perPixel = colonyPixelsPerUm();
  if (!(perPixel > 0)) return;
  const options = [
    { um: 50, label: "50 μm" },
    { um: 20, label: "20 μm" },
    { um: 10, label: "10 μm" },
  ];
  const colonyCanvas = document.querySelector("#colony-view");
  const width = colonyCanvas?.clientWidth || canvas.clientWidth || window.innerWidth;
  const choice = options.find((option) => {
    const pixels = option.um * perPixel;
    return pixels >= 18 && pixels <= width * 0.45;
  }) ?? options[0];
  scaleEl.hidden = false;
  scaleBar.hidden = false;
  scaleLabel.hidden = false;
  scaleLabel.textContent = choice.label;
  scaleBar.style.width = `${THREE.MathUtils.clamp(choice.um * perPixel, 18, width * 0.45)}px`;
}

function updateZoomRead() {
  if (!zoomTimesEl || zoomCrossing) return;
  if (colonyOn()) {
    const times = COLONY_UM / colonyFieldUm();
    zoomTimesEl.textContent = atMinimumZoom() ? "0" : formatTimes(times);
    if (zoomCaptionEl) zoomCaptionEl.textContent = atMinimumZoom() ? (install ? "min zoom" : "minimum zoom") : "zoom";
    return;
  }
  const times = currentTimes();
  zoomTimesEl.textContent = formatTimes(times);
  if (!zoomCaptionEl) return;
  const minLabel = install ? "min zoom" : "minimum zoom";
  const maxLabel = install ? "max zoom" : "maximum zoom";
  if (atMinimumZoom() || times < 0.5) zoomCaptionEl.textContent = minLabel;
  else if (atMaximumZoom()) zoomCaptionEl.textContent = maxLabel;
  else zoomCaptionEl.textContent = "zoom";
}

function startAutoZoom(delay = 1000, to = hairCloseDistance, pass = false, fast = false) {
  stopAutoZoom();
  if (viewMode !== "hair") return;
  holdStill();
  const from = camera.position.length();
  if (!(to < from * 0.98)) {
    maybeClearLeaving();
    if (!pass && canPassThrough() && tourOn) startPassZoom(420);
    else continueTour();
    return;
  }
  const handoff = leaving.visible && loadFit === "arrive";
  const span = Math.log(from / to);
  const duration = fast
    ? THREE.MathUtils.clamp(span * 42, CHAPTER_ZOOM_MIN_MS, CHAPTER_ZOOM_MAX_MS)
    : pass
      ? THREE.MathUtils.clamp(span * 90, 420, 900)
      : handoff
        ? THREE.MathUtils.clamp(span * 220, 1400, 2400)
        : THREE.MathUtils.clamp(span * 380, 2200, 5600);
  autoZoom = { start: performance.now() + delay, from, to, duration, handoff, pass, fast };
}

function startChapterHopZoom() {
  startAutoZoom(CHAPTER_HAIR_HOLD_MS, hairCloseDistance, false, true);
}

function startPassZoom(delay = 280) {
  if (!canPassThrough()) {
    continueTour();
    return;
  }
  startAutoZoom(delay, pastHairDistance(), true);
}

function stepAutoZoom(now) {
  if (!autoZoom || now < autoZoom.start) return;
  const t = Math.min(1, (now - autoZoom.start) / autoZoom.duration);
  const eased = autoZoom.handoff
    ? t * t * (3 - 2 * t)
    : autoZoom.fast
      ? 1 - (1 - t) ** 2.4
      : t * t;
  const distance = Math.exp(
    Math.log(autoZoom.from) + (Math.log(autoZoom.to) - Math.log(autoZoom.from)) * eased,
  );
  camera.position.setLength(distance);
  camera.lookAt(0, 0, 0);
  syncClip();
  updateScaleBar();
  updateScaleLadder();
  updateZoomRead();
  holdStill();
  if (t >= 1) {
    const passed = autoZoom.pass;
    stopAutoZoom();
    maybeClearLeaving();
    if (!passed && canPassThrough() && tourOn) startPassZoom(420);
    else continueTour();
  }
}

function setView(mode, fit = "hair") {
  stopAutoZoom();
  viewMode = mode;
  viewReady = true;
  const hair = mode === "hair";
  hairRing.visible = hair && !install;
  hairGuides.visible = hair && !install;
  hairPanel.hidden = !hair || install;
  hairLinkLabel.textContent = hair ? "Back" : "Hair";
  hairLink.setAttribute("aria-label", hair ? "Back to the object" : "Compare width with a hair");
  hairLink.title = hair ? "Back to the object" : "Compare this size with the width of a hair";
  if (!hair) hairLabel.hidden = true;

  if (hair) {
    minDistance = 8;
    maxDistance = 4_000_000;
  } else {
    minDistance = Math.max(2, modelRadius * 0.35);
    maxDistance = Math.max(120, frameDistance(modelRadius, 1.28) * 2.4);
  }

  const radius = hair ? (install ? HANDOFF_UM * ANGSTROM_PER_UM / 2 : HAIR_DIAMETER_A / 2) : modelRadius;
  // Installation cell view uses the colony camera: straight down, same fill of the circle.
  const margin = hair ? (install ? 1.08 : 1.72) : 0.72;
  const direction = hair
    ? (install ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0.12, 0.06, 1).normalize())
    : new THREE.Vector3(0.62, 0.34, 0.9).normalize();
  const nextFov = install && hair ? 20 : 32;
  if (camera.fov !== nextFov) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
  camera.up.set(0, 1, 0);
  let distance = frameDistance(radius, margin);
  if (!hair && currentModel.units !== "angstrom") {
    syncClip();
    distance = distanceToFitBox(direction, distance, 0.1);
  }
  camera.position.copy(direction.multiplyScalar(distance));
  camera.lookAt(0, 0, 0);
  if (hair) {
    hairFrameDistance = camera.position.length();
    hairCloseDistance = closeHairDistance();
    if (fit === "close") {
      camera.position.setLength(hairCloseDistance);
      camera.lookAt(0, 0, 0);
    }
  }
  syncClip();
  updateScaleBar();
  updateMarker();
  updateHairChrome();
  updateGuideFade();
  updateScaleLadder();
  updateZoomRead();
}

function updateGuideFade() {
  if (install || viewMode !== "hair") {
    guideMaterial.opacity = 0.9;
    hairGuides.visible = false;
    return;
  }
  const logSpan = Math.log(hairFrameDistance) - Math.log(hairCloseDistance);
  const t = logSpan > 0
    ? (Math.log(camera.position.length()) - Math.log(hairCloseDistance)) / logSpan
    : 1;
  const u = THREE.MathUtils.clamp(t / 0.14, 0, 1);
  guideMaterial.opacity = 0.9 * u * u * (3 - 2 * u);
  hairGuides.visible = guideMaterial.opacity > 0.02;
}

function worldPerPixel() {
  const distance = camera.position.length();
  const height = canvas.clientHeight || window.innerHeight;
  return (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance) / height;
}

function scaleChoice() {
  const width = canvas.clientWidth || window.innerWidth;
  const perPixel = worldPerPixel();
  const options = viewMode === "hair"
    ? [
        { angstrom: 10 * ANGSTROM_PER_UM, label: "10 μm" },
        { angstrom: 5 * ANGSTROM_PER_UM, label: "5 μm" },
        { angstrom: 2 * ANGSTROM_PER_UM, label: "2 μm" },
        { angstrom: ANGSTROM_PER_UM, label: "1 μm" },
        { angstrom: 0.5 * ANGSTROM_PER_UM, label: "0.5 μm" },
        { angstrom: 0.2 * ANGSTROM_PER_UM, label: "0.2 μm" },
        { angstrom: 0.1 * ANGSTROM_PER_UM, label: "0.1 μm" },
        { angstrom: 50 * ANGSTROM_PER_NM, label: "50 nm" },
        { angstrom: 20 * ANGSTROM_PER_NM, label: "20 nm" },
        { angstrom: 10 * ANGSTROM_PER_NM, label: "10 nm" },
        { angstrom: 5 * ANGSTROM_PER_NM, label: "5 nm" },
        { angstrom: 2 * ANGSTROM_PER_NM, label: "2 nm" },
        { angstrom: ANGSTROM_PER_NM, label: "1 nm" },
        { angstrom: 5, label: "5 Å" },
        { angstrom: 2, label: "2 Å" },
        { angstrom: 1, label: "1 Å" },
      ]
    : currentModel.units === "angstrom"
      ? [
          { angstrom: ANGSTROM_PER_NM, label: "1 nm" },
          { angstrom: 5 * ANGSTROM_PER_NM, label: "5 nm" },
          { angstrom: 10 * ANGSTROM_PER_NM, label: "10 nm" },
          { angstrom: 50 * ANGSTROM_PER_NM, label: "50 nm" },
        ]
      : [
          { angstrom: 20 * ANGSTROM_PER_UM, label: "20 μm" },
          { angstrom: 10 * ANGSTROM_PER_UM, label: "10 μm" },
          { angstrom: 5 * ANGSTROM_PER_UM, label: "5 μm" },
          { angstrom: 2 * ANGSTROM_PER_UM, label: "2 μm" },
          { angstrom: ANGSTROM_PER_UM, label: "1 μm" },
          { angstrom: 0.5 * ANGSTROM_PER_UM, label: "0.5 μm" },
        ];
  const fitting = options.find((option) => {
    const pixels = option.angstrom / perPixel;
    return pixels >= 18 && pixels <= width * 0.45;
  });
  if (fitting) return fitting;
  return options.reduce((best, option) => {
    const pixels = option.angstrom / perPixel;
    const bestPixels = best.angstrom / perPixel;
    const distance = pixels < 18 ? 18 - pixels : pixels - width * 0.45;
    const bestDistance = bestPixels < 18 ? 18 - bestPixels : bestPixels - width * 0.45;
    return distance < bestDistance ? option : best;
  });
}

function updateScaleBar() {
  if (!modelRadius) return;
  hairLink.hidden = false;
  const width = canvas.clientWidth || window.innerWidth;
  const choice = scaleChoice();
  const pixels = choice.angstrom / worldPerPixel();
  scaleEl.hidden = false;
  scaleBar.hidden = false;
  scaleLabel.hidden = false;
  scaleLabel.textContent = choice.label;
  const barPixels = Number.isFinite(pixels) ? THREE.MathUtils.clamp(pixels, 18, width * 0.45) : 18;
  scaleBar.style.width = `${barPixels}px`;
}

function updateMarker() {
  if (colonyOn() || viewMode !== "hair" || showingPartMarks()) {
    markerEl.hidden = true;
    return;
  }
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  const projected = new THREE.Vector3(0, 0, 0).project(camera);
  const x = rect.left + (projected.x * 0.5 + 0.5) * width;
  const y = rect.top + (-projected.y * 0.5 + 0.5) * height;
  if (!(projected.z > -1 && projected.z < 1) || !Number.isFinite(x) || !Number.isFinite(y)) {
    markerEl.hidden = true;
    return;
  }
  markerEl.hidden = false;
  const radiusPx = modelRadius / worldPerPixel();
  const modelVisible = radiusPx * 2 >= 5;
  markerEl.classList.toggle("model-visible", modelVisible);
  const zoomScale = hairFrameDistance / camera.position.length();
  const labelScale = THREE.MathUtils.clamp(zoomScale, 0.9, 1.7);
  markerEl.style.setProperty("--marker-scale", String(labelScale));
  const gap = 8 * labelScale;
  const labelWidth = markerLabel.offsetWidth || 72;
  const markRight = modelVisible ? x + radiusPx : x + 4;
  let labelX = markRight + gap;
  const maxX = rect.right - 8 - labelWidth;
  if (labelX > maxX) labelX = Math.max(rect.left + 8, maxX);
  const labelY = THREE.MathUtils.clamp(y, rect.top + 16, rect.bottom - 16);
  markerEl.style.transform = `translate(${labelX}px, ${labelY}px) translateY(-50%)`;
}

function updateHairChrome() {
  if (!viewReady) return;
  const showHair = showingHairDiameter();
  hairRing.visible = showHair;
  hairPanel.hidden = !showHair || install;
  if (!showHair) hairLabel.hidden = true;
  else updateHairLabel();
}

function updateHairLabel() {
  if (!showingHairDiameter()) {
    hairLabel.hidden = true;
    return;
  }
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  const edge = new THREE.Vector3(install ? -HAIR_DIAMETER_A / 2 : HAIR_DIAMETER_A / 2, 0, 0).applyQuaternion(camera.quaternion);
  const projected = edge.project(camera);
  const x = rect.left + (projected.x * 0.5 + 0.5) * width;
  const y = rect.top + (-projected.y * 0.5 + 0.5) * height;
  const onScreen = projected.z < 1 && y >= rect.top && y <= rect.bottom;
  if (!onScreen) {
    hairLabel.hidden = true;
    return;
  }
  hairLabel.textContent = "human hair diameter";
  const zoomScale = hairFrameDistance / camera.position.length();
  const labelScale = THREE.MathUtils.clamp(zoomScale, 0.9, 1.7);
  hairLabel.hidden = false;
  hairLabel.style.setProperty("--marker-scale", String(labelScale));
  const labelWidth = hairLabel.offsetWidth || 140;
  let labelX = x + 10 * labelScale;
  let labelY = y;
  if (install) {
    labelX = x + 12 * labelScale;
    labelY = y;
    const minX = rect.left + 16;
    const maxInside = rect.right - 16 - labelWidth;
    labelX = THREE.MathUtils.clamp(labelX, minX, Math.max(minX, maxInside));
    labelY = THREE.MathUtils.clamp(labelY, rect.top + 28, rect.bottom - 28);
  } else {
    const maxX = window.innerWidth - 8 - labelWidth;
    if (labelX > maxX) labelX = Math.max(8, x - 10 * labelScale - labelWidth);
  }
  hairLabel.style.transform = `translate(${labelX}px, ${labelY}px) translateY(-50%)`;
}

function formatSize(size) {
  if (currentModel.units !== "angstrom") {
    const um = (value) => (value / ANGSTROM_PER_UM).toFixed(1);
    const mesh = `${um(size.x)} × ${um(size.y)} × ${um(size.z)} μm on this mesh`;
    if (currentModel.typicalLongestUm && currentModel.subject === "cell") {
      return `Cell body shown at a typical length of ${currentModel.typicalLongestUm} μm (${mesh}).`;
    }
    const longest = Math.max(size.x, size.y, size.z) / ANGSTROM_PER_UM;
    return `About ${longest.toFixed(1)} μm on the long side (${mesh}).`;
  }
  const longest = Math.max(size.x, size.y, size.z);
  const nm = longest / ANGSTROM_PER_NM;
  return `About ${nm.toFixed(1)} nm on the long side (${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} Å).`;
}

function formatHair(longestA) {
  const times = Math.round(HAIR_DIAMETER_A / longestA);
  return `A head hair is about ${HAIR_DIAMETER_UM} μm wide, roughly ${times.toLocaleString("en")} times this ${currentModel.subject}.`;
}

function prepare(root) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (currentModel.units === "micrometre") {
    root.scale.multiplyScalar(ANGSTROM_PER_UM);
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  } else if (currentModel.typicalLongestUm) {
    const longest = Math.max(size.x, size.y, size.z);
    root.scale.multiplyScalar((currentModel.typicalLongestUm * ANGSTROM_PER_UM) / longest);
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  }
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  if (currentModel.color) {
    material.color.set(currentModel.color);
    material.roughness = currentModel.roughness ?? 0.42;
  }
  root.traverse((child) => {
    if (child.isMesh) {
      if (!currentModel.keepMaterials) child.material = material;
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
  modelSize = size.clone();
  modelRadius = size.length() / 2;
  modelLongestA = currentModel.typicalLongestUm
    ? currentModel.typicalLongestUm * ANGSTROM_PER_UM
    : Math.max(size.x, size.y, size.z);
  sizeUmByUrl.set(currentModel.url, modelLongestA / ANGSTROM_PER_UM);
  const note = formatScaleNote(size);
  scaleNoteEl.textContent = note;
  scaleNoteEl.title = formatSize(size);
  factSizeEl.textContent = note;
  hairEl.textContent = formatHair(modelLongestA);
  return size;
}

function formatScaleNote(size) {
  const longestA = Math.max(size.x, size.y, size.z);
  let text;
  if (currentModel.units === "angstrom") {
    const nm = longestA / ANGSTROM_PER_NM;
    text = `~${nm < 10 ? nm.toFixed(1) : Math.round(nm)} nm`;
  } else if (currentModel.typicalLongestUm) {
    text = `~${currentModel.typicalLongestUm} µm`;
  } else {
    const um = longestA / ANGSTROM_PER_UM;
    text = `~${um >= 10 ? um.toFixed(0) : um.toFixed(1)} µm`;
  }
  if (currentModel.viewType !== "PART" || !currentModel.cellUm) return text;
  const partUm = currentModel.subject === "cell" && currentModel.typicalLongestUm
    ? currentModel.typicalLongestUm
    : longestA / ANGSTROM_PER_UM;
  const jump = currentModel.cellUm / partUm;
  if (jump >= 1.5) {
    const times = jump >= 10 ? Math.round(jump) : jump.toFixed(1);
    return `${text} · ~${times}× closer`;
  }
  if (jump <= 0.67) {
    const times = 1 / jump;
    const shown = times >= 10 ? Math.round(times) : times.toFixed(1);
    return `${text} · ~${shown}× wider`;
  }
  return text;
}

function turnProtein(dx, dy) {
  const speed = 0.008;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const yaw = new THREE.Quaternion().setFromAxisAngle(up, dx * speed);
  const pitch = new THREE.Quaternion().setFromAxisAngle(right, dy * speed);
  protein.quaternion.premultiply(pitch).premultiply(yaw);
}

function pauseSpin() {
  spinAmount = 0;
  spinResumeAt = Number.POSITIVE_INFINITY;
}

function releaseSpin() {
  spinResumeAt = performance.now() + SPIN_RESUME_MS;
}

function stepAutoSpin(now) {
  const dt = lastSpinAt ? Math.min(0.05, (now - lastSpinAt) / 1000) : 0;
  lastSpinAt = now;
  if (reduceMotion.matches || dragging || autoZoom || viewMode === "hair" || now < spinResumeAt || now < zoomQuietUntil || !protein.children.length) {
    if (dragging || reduceMotion.matches || autoZoom || viewMode === "hair" || now < zoomQuietUntil) spinAmount = 0;
    return;
  }
  spinAmount = Math.min(1, spinAmount + dt / 0.9);
  if (spinAmount <= 0 || dt <= 0) return;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const yaw = new THREE.Quaternion().setFromAxisAngle(up, SPIN_RAD_PER_SEC * spinAmount * dt);
  protein.quaternion.premultiply(yaw);
}

function nextOrganismStart() {
  const here = organismIndexOf(currentModel);
  if (here < 0) return CHAPTER_STARTS[0] ?? -1;
  const next = ORGANISMS[(here + 1) % ORGANISMS.length];
  return CHAPTER_STARTS[CHAPTERS.indexOf(next)] ?? -1;
}

function distanceForField(fieldUm) {
  const fov = THREE.MathUtils.degToRad(camera.fov);
  return (fieldUm * ANGSTROM_PER_UM) / (2 * Math.tan(fov / 2));
}

function enterInstallCell(fit = "hair") {
  hideColony();
  setView("hair", "hair");
  hairFrameDistance = Math.max(distanceForField(HANDOFF_UM), hairCloseDistance * 1.04);
  if (fit === "close") placeCamera(hairCloseDistance);
  else placeCamera(hairFrameDistance);
  updateInstallId();
  updateScaleLadder();
  updateZoomRead();
}

function zoomIntoModel(index) {
  if (index < 0) return;
  stopAutoZoom();
  stopTour();
  if (install && colonyOn()) hideColony();
  if (index === modelIndex) {
    if (install) enterInstallCell("close");
    else if (biggerThanHair()) setView("full");
    else setView("hair", "close");
    return;
  }
  carryDistance = camera.position.length();
  showModel(index, { fit: "arrive" });
}

function placeCamera(distance) {
  camera.position.setLength(distance);
  camera.lookAt(0, 0, 0);
  syncClip();
  updateScaleBar();
  updateMarker();
  updateHairChrome();
  updateGuideFade();
  updateScaleLadder();
  updateZoomRead();
}

function applyLoadedView() {
  if (install && loadFit !== "start") hideColony();
  if (
    loadFit === "object"
    || ((loadFit === "start" || loadFit === "arrive" || loadFit === "close" || loadFit === "back") && biggerThanHair())
  ) {
    setView("full");
    carryDistance = 0;
    if (loadFit === "arrive" || loadFit === "close") continueTour();
    return;
  }

  setView("hair", "hair");
  if (rungHere() > 0) {
    const far = carryDistance > hairCloseDistance * 1.02 ? carryDistance : sizeFarDistance();
    hairFrameDistance = Math.max(far, partArriveDistance(), hairCloseDistance * 1.04);
  }

  if (loadFit === "close" || loadFit === "back") {
    const distance = loadFit === "back" && carryDistance > 0
      ? THREE.MathUtils.clamp(carryDistance, hairCloseDistance, hairFrameDistance)
      : hairCloseDistance;
    placeCamera(distance);
    carryDistance = 0;
    maybeClearLeaving();
    if (loadFit === "close") continueTour();
    return;
  }

  if (loadFit === "arrive") {
    const from = carryDistance > 0 ? carryDistance : hairFrameDistance;
    const start = rungHere() > 0 ? Math.max(from, partArriveDistance()) : from;
    if (start > hairFrameDistance) hairFrameDistance = start;
    placeCamera(Math.max(start, hairCloseDistance));
    carryDistance = 0;
    startAutoZoom(80);
    if (autoZoom) beginArriveScale();
    return;
  }

  carryDistance = 0;
  updateHairChrome();
  clearLeaving();
  if (loadFit === "start") {
    if (install) {
      if (chapterHop) {
        chapterHop = false;
        hideColony();
        stopColonyTour();
        tourOn = true;
        updateInstallId();
        updateScaleLadder();
        updateZoomRead();
        startChapterHopZoom();
      } else {
        showColony(1);
        updateInstallId();
        updateScaleLadder();
        updateZoomRead();
        updateColonyScale();
        if (tourOn) startColonyTour();
      }
    } else if (chapterHop) {
      chapterHop = false;
      startChapterHopZoom();
    } else {
      startAutoZoom();
    }
  }
}

function enterScale(index, fit) {
  if (index < 0 || zoomCrossing) return;
  zoomCrossing = true;
  carryDistance = camera.position.length();
  showModel(index, { fit });
}

function continueTour() {
  if (!tourOn || zoomCrossing || !modelRadius) return;
  const ladder = chapterLadder();
  const here = ladder.findIndex((entry) => entry.index === modelIndex);
  if (here < 0 || here >= ladder.length - 1) {
    tourOn = false;
    return;
  }
  window.setTimeout(() => {
    if (!tourOn || zoomCrossing) return;
    enterScale(ladder[here + 1].index, "arrive");
  }, 800);
}

function maybeCrossScale(zoomingIn) {
  if (zoomCrossing || !modelRadius) return false;
  const ladder = chapterLadder();
  const here = ladder.findIndex((entry) => entry.index === modelIndex);
  if (here < 0) return false;
  if (zoomingIn && (canPassThrough() ? framedPast() : framedClose())) {
    if (here < ladder.length - 1) {
      enterScale(ladder[here + 1].index, "arrive");
      return true;
    }
    return true;
  }
  if (!zoomingIn && here > 0 && framedFar()) {
    enterScale(ladder[here - 1].index, "back");
    return true;
  }
  if (!zoomingIn && here === 0 && viewMode === "hair" && framedFar()) {
    if (install) {
      showColony(colonyHandoffZoom());
      updateInstallId();
      updateScaleLadder();
      updateZoomRead();
      updateColonyScale();
    }
    return true;
  }
  if (!zoomingIn && here === 0 && viewMode !== "hair" && framedFar() && hairIsStart()) {
    setView("hair", "hair");
    return true;
  }
  return false;
}

function zoomBy(factor) {
  stopAutoZoom();
  stopColonyTour();
  stopTour();
  holdStill();
  if (colonyOn()) {
    zoomColony(factor);
    updateInstallId();
    updateScaleLadder();
    updateZoomRead();
    updateColonyScale();
    return;
  }
  const zoomingIn = factor < 1;
  if (zoomingIn && (canPassThrough() ? framedPast() : framedClose())) {
    if (maybeCrossScale(true)) return;
  }
  let distance = camera.position.length() * factor;
  if (viewMode === "hair") {
    const nearStop = canPassThrough() ? pastHairDistance() : hairCloseDistance;
    if (zoomingIn && camera.position.length() > nearStop && distance < nearStop) {
      distance = nearStop;
    }
    if (!zoomingIn && camera.position.length() < hairFrameDistance && distance > hairFrameDistance) {
      distance = hairFrameDistance;
    }
    distance = THREE.MathUtils.clamp(
      distance,
      canPassThrough() ? pastHairDistance() : hairCloseDistance,
      hairFrameDistance,
    );
  } else {
    distance = THREE.MathUtils.clamp(distance, minDistance, maxDistance);
  }
  camera.position.setLength(distance);
  camera.lookAt(0, 0, 0);
  syncClip();
  updateScaleBar();
  updateMarker();
  updateHairChrome();
  maybeClearLeaving();
  if (!zoomingIn) maybeCrossScale(false);
  updateScaleLadder();
  updateZoomRead();
}

canvas.addEventListener("pointerdown", (event) => {
  stopAutoZoom();
  stopTour();
  pauseSpin();
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  turnProtein(event.clientX - lastX, event.clientY - lastY);
  lastX = event.clientX;
  lastY = event.clientY;
});

canvas.addEventListener("pointerup", () => {
  dragging = false;
  releaseSpin();
});

canvas.addEventListener("pointercancel", () => {
  dragging = false;
  releaseSpin();
});

canvas.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    zoomBy(event.deltaY > 0 ? (canPassThrough() ? 1.28 : 1.2) : framedClose() && canPassThrough() ? 0.72 : canPassThrough() ? 0.86 : 0.92);
  },
  { passive: false },
);

zoomIn.addEventListener("click", () => zoomBy(framedClose() && canPassThrough() ? 0.62 : 0.82));
zoomOut.addEventListener("click", () => zoomBy(1.36));
hairLink.addEventListener("click", () => setView(viewMode === "hair" ? "full" : "hair", "hair"));

function clearPartMarks() {
  partMarks = [];
  partMarksEl.hidden = true;
  partLinesEl.replaceChildren();
  partMarksEl.querySelectorAll(".part-mark").forEach((node) => node.remove());
}

function addPartMarks(root) {
  clearPartMarks();
  if (!currentModel.marks?.length) return;
  partMarksEl.hidden = false;
  for (const mark of currentModel.marks) {
    const anchor = new THREE.Object3D();
    anchor.position.fromArray(mark.at);
    root.add(anchor);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "part-mark";
    button.textContent = mark.label;
    button.addEventListener("click", () => {
      const target = MODELS.findIndex(
        (model) => model.chapterIndex === currentModel.chapterIndex && model.title === mark.title,
      );
      if (target >= 0) zoomIntoModel(target);
    });
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "4.4");
    dot.setAttribute("fill", "#e8c992");
    dot.setAttribute("stroke", "rgba(18, 16, 14, 0.85)");
    dot.setAttribute("stroke-width", "1.2");
    partLinesEl.append(line, dot);
    partMarksEl.append(button);
    partMarks.push({ anchor, button, line, dot, lift: mark.lift || 0 });
  }
}

function showingPartMarks() {
  if (colonyOn()) return false;
  if (!partMarks.length) return false;
  if (viewMode === "hair") return framedClose() && camera.position.length() >= hairCloseDistance * 0.92;
  return true;
}

function updatePartMarks() {
  if (!showingPartMarks()) {
    partMarksEl.hidden = true;
    return;
  }
  partMarksEl.hidden = false;
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  const placed = [];
  for (const mark of partMarks) {
    const world = mark.anchor.getWorldPosition(new THREE.Vector3());
    const projected = world.clone().project(camera);
    const x = rect.left + (projected.x * 0.5 + 0.5) * width;
    const y = rect.top + (-projected.y * 0.5 + 0.5) * height;
    const visible = projected.z > -1 && projected.z < 1 && Number.isFinite(x) && Number.isFinite(y);
    mark.button.hidden = !visible;
    mark.line.style.display = visible ? "" : "none";
    mark.dot.style.display = visible ? "" : "none";
    if (!visible) continue;
    mark.dot.setAttribute("cx", String(x));
    mark.dot.setAttribute("cy", String(y));
    const labelWidth = mark.button.offsetWidth || 72;
    const center = new THREE.Vector3(0, 0, 0).project(camera);
    const cx = rect.left + (center.x * 0.5 + 0.5) * width;
    const cy = rect.top + (-center.y * 0.5 + 0.5) * height;
    let dx = x - cx;
    let dy = y - cy;
    const span = Math.hypot(dx, dy) || 1;
    dx /= span;
    dy /= span;
    let labelY = y + dy * 52 + mark.lift * 28;
    const flip = dx < -0.15 || x + 64 + labelWidth > rect.right - 8;
    let labelX = flip ? x + dx * 52 - labelWidth : x + dx * 52;
    if (!flip && labelX < x + 42) labelX = x + 42;
    if (flip && labelX + labelWidth > x - 42) labelX = x - 42 - labelWidth;
    mark.button.classList.toggle("flip", flip);
    labelX = THREE.MathUtils.clamp(labelX, rect.left + 14, rect.right - labelWidth - 8);
    for (const other of placed) {
      if (Math.abs(labelY - other.y) < 16 && Math.abs(labelX - other.x) < 140) labelY = other.y + 16;
    }
    labelY = THREE.MathUtils.clamp(labelY, rect.top + 16, rect.bottom - 16);
    placed.push({ x: labelX, y: labelY });
    mark.button.style.transform = `translate(${labelX}px, ${labelY}px) translateY(-50%)`;
    const lineEndX = flip ? labelX + labelWidth + 8 : labelX - 8;
    mark.line.setAttribute("x1", String(x));
    mark.line.setAttribute("y1", String(y));
    mark.line.setAttribute("x2", String(lineEndX));
    mark.line.setAttribute("y2", String(labelY));
  }
}

function toneOf(model) {
  if (model.color) return model.color;
  const note = model.colourNote || "";
  if (/heme|red|cytochrome|rose|pink/i.test(note)) return "#c47a6a";
  if (/rust|iron/i.test(note)) return "#c0582c";
  if (/green|yellow/i.test(note)) return "#8aa05a";
  if (/blue/i.test(note)) return "#6a8aa0";
  if (/colourless|pale|cream|white/i.test(note)) return "#e4e0d6";
  return "#e4c48a";
}

function fillMoreInfo() {
  const colour = currentModel.colourNote || "";
  colourNoteEl.textContent = colour;
  colourNoteEl.hidden = !colour;
  paintColourCover();
  moreName.innerHTML = currentModel.organism
    ? `<em>${currentModel.organism}</em>`
    : currentModel.title;
  moreColour.textContent = colour || currentModel.provenance;
  const sourceLinks = currentModel.source.links
    .map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`)
    .join(" · ");
  const credit = sourceLinks || "Made for this viewer";
  const extra = currentModel.source.more ? `<p>${currentModel.source.more}</p>` : "";
  moreSource.innerHTML = `${credit}${extra}`;
  moreCopy.innerHTML = currentModel.notes.map((note) => `<p>${note}</p>`).join("");
}

function showModel(index, options = {}) {
  modelIndex = (index + MODELS.length) % MODELS.length;
  currentModel = MODELS[modelIndex];
  loadFit = options.fit ?? "start";
  chapterHop = options.hop === true;
  if (loadFit === "start" || loadFit === "object") carryDistance = 0;
  updateTitleHeader();
  const hash = new URLSearchParams();
  hash.set("chapter", currentModel.chapterId);
  hash.set("step", String(currentModel.stepIndex));
  if (location.hash.slice(1) !== hash.toString()) {
    history.replaceState(null, "", `${location.pathname}${location.search}#${hash.toString()}`);
  }
  fillMoreInfo();
  if (isMediaOverlayOpen()) closeMediaOverlay();
  updateMediaTray(currentModel.chapterId, currentModel.stepIndex);
  scaleNoteEl.textContent = "Measuring…";
  factSizeEl.textContent = "Measuring…";
  canvas.setAttribute("aria-label", `3D view of ${currentModel.title}`);
  markerLabel.textContent = currentModel.subject;
  hairUnitEl.textContent = currentModel.units === "angstrom"
    ? "1 unit = 1 Å = 0.1 nm."
    : currentModel.units === "micrometre"
      ? "1 unit in the file = 1 μm."
      : `Shown at a typical length of ${currentModel.typicalLongestUm} μm.`;
  document.title = `${currentModel.title} · Organisms`;
  hairLink.hidden = false;

  if (loadFit === "arrive" || loadFit === "back") stashLeaving();
  else {
    clearLeaving();
    while (protein.children.length) protein.remove(protein.children[0]);
    protein.quaternion.identity();
  }
  clearPartMarks();

  loader.load(
    currentModel.url,
    (gltf) => {
      prepare(gltf.scene);
      addPartMarks(gltf.scene);
      protein.add(gltf.scene);
      applyLoadedView();
      handoffPending = false;
      if (loadFit === "arrive") leaving.visible = false;
      maybeClearLeaving();
      prefetchChapterSizes();
      updatePartsNav();
      zoomCrossing = false;
    },
    undefined,
    (error) => {
      scaleNoteEl.textContent = "The model failed to load.";
      factSizeEl.textContent = "The model failed to load.";
      handoffPending = false;
      zoomCrossing = false;
      console.error(error);
    },
  );
}

const loader = new GLTFLoader();
prevModel.addEventListener("click", () => showOrganism(-1));
nextModel.addEventListener("click", () => showOrganism(1));

function startFromHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  const chapterId = params.get("chapter");
  const step = Number(params.get("step"));
  const chapterIndex = CHAPTERS.findIndex((chapter) => chapter.id === chapterId);
  if (chapterIndex < 0) return { index: 0, fit: "start" };
  const start = CHAPTER_STARTS[chapterIndex];
  const steps = CHAPTERS[chapterIndex].steps.length;
  const offset = Number.isFinite(step) ? Math.min(Math.max(0, step), steps - 1) : 0;
  return { index: start + offset, fit: offset > 0 ? "close" : "start" };
}

if (install) {
  startInstallColony(document.querySelector("#colony-view"), {
    onEnterCell() {
      enterInstallCell("hair");
      if (tourOn) startChapterHopZoom();
    },
    onLeave() {
      stopTour();
    },
  });
}

const boot = startFromHash();
showModel(boot.index, { fit: boot.fit });
tryOpenRefFromHash();
window.addEventListener("hashchange", () => {
  const target = startFromHash();
  if (target.index !== modelIndex) showModel(target.index, { fit: target.fit });
  else tryOpenRefFromHash();
});

window.addEventListener("resize", resize);

resize();

function tick(now) {
  stepAutoZoom(now);
  stepAutoSpin(now);
  if (leaving.visible) leaving.quaternion.copy(protein.quaternion);
  updateLeavingFade();
  updateArriveScale();
  maybeClearLeaving();
  updateHairChrome();
  updateInstallId();
  if (hairRing.visible) {
    hairRing.quaternion.copy(camera.quaternion);
  }
  if (hairGuides.visible) {
    hairGuides.quaternion.copy(camera.quaternion);
  }
  updateMarker();
  updatePartMarks();
  updateGuideFade();
  updateZoomRead();
  if (colonyOn()) updateColonyScale();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

tick();
