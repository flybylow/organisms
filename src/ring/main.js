import * as THREE from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { along, distant, founder, KEYS } from "./genes.js";
import { foxMesh, PEG } from "./fox.js";
import {
  BLOCK_D,
  BLOCK_OUT,
  hubSize,
  makeBone,
  makeDrive,
  makeOuterHub,
  makePin,
  makePlates,
  makeStop,
  makeWire,
} from "./knuckle.js";

const canvas = document.querySelector("#view");
const nEl = document.querySelector("#n");
const nestEl = document.querySelector("#nest");
const stepEl = document.querySelector("#step");
const stepsEl = document.querySelector("#steps");
const lookBtns = {
  skeleton: document.querySelector("#look-skeleton"),
  both: document.querySelector("#look-both"),
  skin: document.querySelector("#look-skin"),
};
const previewBtns = {
  head: document.querySelector("#preview-head"),
  row: document.querySelector("#preview-row"),
  circle: document.querySelector("#preview-circle"),
};
const geneEls = {
  a: Object.fromEntries(KEYS.map((k) => [k, document.querySelector(`#a-${k}`)])),
  b: Object.fromEntries(KEYS.map((k) => [k, document.querySelector(`#b-${k}`)])),
};
const adminHit = document.querySelector("#ring-admin-hit");
const admin = document.querySelector("#ring-admin");
const adminDone = document.querySelector("#ring-admin-done");

function setAdmin(open) {
  admin.hidden = !open;
  adminHit.setAttribute("aria-expanded", String(open));
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x161412, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x161412, 40, 140);

const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2000);

const key = new THREE.DirectionalLight(0xfff6ea, 3.1);
key.position.set(40, 52, 36);
const fill = new THREE.DirectionalLight(0xd8e0ee, 0.55);
fill.position.set(-40, 16, 24);
const rim = new THREE.DirectionalLight(0xfff0d8, 0.85);
rim.position.set(8, 18, -50);
scene.add(key, fill, rim, new THREE.AmbientLight(0x3a342e, 0.7));

const boneMat = new THREE.MeshStandardMaterial({
  color: 0xddd3c4,
  roughness: 0.48,
  metalness: 0.02,
  side: THREE.DoubleSide,
});
const vaseMat = new THREE.MeshStandardMaterial({
  color: 0xf0e6d6,
  roughness: 0.62,
  metalness: 0,
  flatShading: true,
  side: THREE.DoubleSide,
});
const hubMat = new THREE.MeshStandardMaterial({
  color: 0xc9bfb2,
  roughness: 0.5,
  metalness: 0.03,
});
const plateMat = new THREE.MeshStandardMaterial({
  color: 0xc6bbae,
  roughness: 0.55,
  metalness: 0.04,
});
const axleMat = new THREE.MeshStandardMaterial({
  color: 0xb8bcc0,
  roughness: 0.28,
  metalness: 0.85,
});
const pinMat = new THREE.MeshStandardMaterial({
  color: 0xe4c48a,
  roughness: 0.35,
  metalness: 0.15,
});
const stopMat = new THREE.MeshStandardMaterial({
  color: 0x8a8178,
  roughness: 0.5,
  metalness: 0.05,
});
const ghostMat = new THREE.MeshStandardMaterial({
  color: 0xf0e6d6,
  roughness: 0.48,
  metalness: 0,
  transparent: true,
  opacity: 0.34,
  side: THREE.DoubleSide,
  depthWrite: false,
});

const drive = new THREE.Group();
const outer = new THREE.Group();
const fixed = new THREE.Group();
const foxes = new THREE.Group();
scene.add(fixed, drive, outer, foxes);

const state = {
  n: 12,
  nest: 0.28,
  step: 0,
  look: "both",
  preview: "circle",
  plates: true,
  pin: "drive",
  a: founder(),
  b: distant(),
  blockOut: BLOCK_OUT,
  clamp: { inner: 8, outer: 16, y0: -4, y1: 4 },
};

const drag = { on: false, x: 0, y: 0, az: 0.55, el: 0.16, dist: 52 };

function matFor(ghost) {
  if (ghost) return ghostMat;
  return state.look === "skeleton" ? boneMat : vaseMat;
}

function applyLook() {
  const circle = state.preview === "circle";
  const showSkel = circle && state.look !== "skin";
  drive.visible = showSkel;
  outer.visible = showSkel;
  fixed.visible = showSkel;
  foxes.visible = !circle || state.look !== "skeleton";
  for (const [name, btn] of Object.entries(lookBtns)) {
    btn.setAttribute("aria-pressed", String(state.look === name));
  }
}

function applyPreview() {
  for (const [name, btn] of Object.entries(previewBtns)) {
    btn.setAttribute("aria-pressed", String(state.preview === name));
  }
  if (state.preview === "head") {
    scene.fog.near = 28;
    scene.fog.far = 120;
  } else if (state.preview === "row") {
    scene.fog.near = 80;
    scene.fog.far = 900;
  } else {
    scene.fog.near = 160;
    scene.fog.far = 300;
  }
}

function readGenes(side) {
  const g = {};
  for (const k of KEYS) g[k] = Number(geneEls[side][k].value);
  return g;
}

function writeGenes(side, g) {
  for (const k of KEYS) {
    geneEls[side][k].value = String(g[k]);
    document.querySelector(`#${side}-${k}-read`).textContent = g[k].toFixed(2);
  }
}

function read() {
  state.n = Number(nEl.value);
  state.nest = Number(nestEl.value);
  state.step = THREE.MathUtils.clamp(Number(stepEl.value), 0, state.n - 1);
  state.a = readGenes("a");
  state.b = readGenes("b");
  stepEl.max = String(state.n - 1);
  if (Number(stepEl.value) !== state.step) stepEl.value = String(state.step);
  document.querySelector("#n-read").textContent = String(state.n);
  document.querySelector("#nest-read").textContent = state.nest.toFixed(2);
  document.querySelector("#step-read").textContent = `${state.step + 1} / ${state.n}`;
  writeGenes("a", state.a);
  writeGenes("b", state.b);
  applyLook();
  applyPreview();
}

function clear(group) {
  while (group.children.length) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
  }
}

function addHead(genes, ghost) {
  const geo = foxMesh(genes);
  const mesh = new THREE.Mesh(geo, matFor(ghost));
  mesh.userData.genes = genes;
  foxes.add(mesh);
  return mesh;
}

function paintSteps() {
  stepsEl.replaceChildren();
  for (let i = 0; i < state.n; i += 1) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.i = String(i);
    btn.textContent = String(i + 1);
    btn.setAttribute("aria-pressed", String(i === state.step));
    btn.setAttribute("aria-label", `Step ${i + 1}`);
    stepsEl.append(btn);
  }
}

function insertDepth() {
  return 3.15 + state.nest * 2.4;
}

/** Centre spacing so each crossed sheet enters the next subunit. */
function matePitch(a, b) {
  return a.geometry.boundingBox.max.x - b.geometry.boundingBox.min.x - insertDepth();
}

function buildBones() {
  clear(drive);
  clear(outer);
  clear(fixed);
  if (state.preview !== "circle") return;
  const { blockOut } = state;
  fixed.add(makeWire(axleMat, blockOut), makeStop(stopMat, blockOut));
  drive.add(makeDrive(hubMat, blockOut));
  outer.add(makeOuterHub(hubMat, blockOut));
  if (state.plates) {
    outer.add(
      makePlates(plateMat, blockOut, state.clamp.inner, state.clamp.outer, state.clamp.y0, state.clamp.y1),
    );
  }
  const wallOut = blockOut - BLOCK_D;
  for (let i = 0; i < state.n; i += 1) {
    const bone = makeBone(boneMat, wallOut);
    bone.rotation.y = (i / state.n) * Math.PI * 2;
    outer.add(bone);
  }
  const pin = makePin(pinMat, blockOut);
  const { inZ, outZ } = hubSize(blockOut);
  pin.position.z = state.pin === "drive" ? inZ : outZ;
  outer.add(pin);
}

function buildFoxes() {
  clear(foxes);
  const { n, a, b, preview, step } = state;
  if (preview === "head") {
    addHead(along(a, b, step, n), false);
    return;
  }
  if (preview === "row") {
    const meshes = [];
    for (let i = 0; i < n; i += 1) meshes.push(addHead(along(a, b, i, n), false));
    let x = 0;
    meshes[0].position.x = 0;
    for (let i = 1; i < meshes.length; i += 1) {
      x += matePitch(meshes[i - 1], meshes[i]);
      meshes[i].position.x = x;
    }
    const mid = (meshes[0].position.x + meshes[meshes.length - 1].position.x) / 2;
    for (const m of meshes) m.position.x -= mid;
    return;
  }
  const meshes = [];
  for (let i = 0; i < n; i += 1) meshes.push(addHead(along(a, b, i, n), false));
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += matePitch(meshes[i], meshes[(i + 1) % n]);
  const pitch = sum / n;
  const minRad = 9 - PEG.z1 - 0.2;
  const rad = THREE.MathUtils.clamp(pitch / (2 * Math.sin(Math.PI / n)), minRad, 32);
  state.blockOut = rad + PEG.z1 + 0.12;
  let inner = Infinity;
  let outer = 0;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i += 1) {
    const ang = (i / n) * Math.PI * 2;
    meshes[i].rotation.y = ang;
    meshes[i].position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad);
    const box = meshes[i].geometry.boundingBox;
    inner = Math.min(inner, rad + Math.max(box.min.z, PEG.z1));
    outer += rad + Math.max(box.max.z, 0);
    y0 = Math.min(y0, box.min.y);
    y1 = Math.max(y1, box.max.y);
  }
  state.clamp = { inner, outer: outer / n, y0, y1 };
}

function framePreview() {
  if (state.preview === "head") {
    drag.az = 0.98;
    drag.el = 0.12;
    drag.dist = 46;
  } else if (state.preview === "row") {
    drag.az = 0.2;
    drag.el = 1.15;
    drag.dist = THREE.MathUtils.clamp(8 * state.n, 64, 130);
  } else {
    drag.az = 0.95;
    drag.el = 0.16;
    drag.dist = THREE.MathUtils.clamp(state.clamp.outer * 3.4, 84, 150);
  }
}

function build() {
  buildFoxes();
  buildBones();
  paintSteps();
  applyLook();
  if (state.preview === "circle") {
    drag.dist = THREE.MathUtils.clamp(state.clamp.outer * 3.4, 84, 150);
  }
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}

function lookAtY() {
  if (state.preview !== "head" || !foxes.children[0]) return 0;
  const bb = foxes.children[0].geometry.boundingBox;
  return (bb.min.y + bb.max.y) / 2;
}

function placeCam() {
  const { az, el, dist } = drag;
  const ty = lookAtY();
  camera.position.set(
    Math.cos(el) * Math.sin(az) * dist,
    ty + Math.sin(el) * dist * 0.9,
    Math.cos(el) * Math.cos(az) * dist,
  );
  camera.lookAt(0, ty, 0);
}

canvas.addEventListener("pointerdown", (e) => {
  drag.on = true;
  drag.x = e.clientX;
  drag.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointerup", () => {
  drag.on = false;
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag.on) return;
  drag.az -= (e.clientX - drag.x) * 0.006;
  drag.el = THREE.MathUtils.clamp(drag.el + (e.clientY - drag.y) * 0.004, -0.15, 1.35);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const lo = state.preview === "head" ? 22 : state.preview === "row" ? 80 : 40;
    const hi = state.preview === "head" ? 120 : state.preview === "row" ? 700 : 280;
    drag.dist = THREE.MathUtils.clamp(drag.dist + e.deltaY * 0.08, lo, hi);
  },
  { passive: false },
);

const platesBtn = document.querySelector("#plates");

function applyPlates() {
  platesBtn.setAttribute("aria-pressed", String(state.plates));
}

const live = [nEl, nestEl, stepEl, ...KEYS.flatMap((k) => [geneEls.a[k], geneEls.b[k]])];
for (const el of live) {
  el.addEventListener("input", () => {
    read();
    if (el === nEl) state.step = Math.min(state.step, state.n - 1);
    build();
    if (el === nEl) framePreview();
  });
}

for (const [name, btn] of Object.entries(lookBtns)) {
  btn.addEventListener("click", () => {
    state.look = name;
    applyLook();
    build();
  });
}

for (const [name, btn] of Object.entries(previewBtns)) {
  btn.addEventListener("click", () => {
    state.preview = name;
    applyPreview();
    framePreview();
    build();
  });
}

platesBtn.addEventListener("click", () => {
  state.plates = !state.plates;
  applyPlates();
  build();
});

const pinDriveBtn = document.querySelector("#pin-drive");
const pinParkBtn = document.querySelector("#pin-park");

function applyPin() {
  pinDriveBtn.setAttribute("aria-pressed", String(state.pin === "drive"));
  pinParkBtn.setAttribute("aria-pressed", String(state.pin === "park"));
}

function setPin(mode) {
  if (mode === "park") outer.rotation.y = 0;
  else drive.rotation.y = outer.rotation.y;
  state.pin = mode;
  applyPin();
}

pinDriveBtn.addEventListener("click", () => setPin("drive"));
pinParkBtn.addEventListener("click", () => setPin("park"));

adminHit.addEventListener("click", () => setAdmin(admin.hidden));
adminDone.addEventListener("click", () => setAdmin(false));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || admin.hidden) return;
  setAdmin(false);
  event.preventDefault();
});

stepsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  state.step = Number(btn.dataset.i);
  stepEl.value = String(state.step);
  read();
  build();
});

read();
applyPlates();
applyPin();
setAdmin(true);
framePreview();
build();
placeCam();
resize();
window.addEventListener("resize", resize);

function downloadStl(name, object) {
  const exporter = new STLExporter();
  const buf = exporter.parse(object, { binary: true });
  const blob = new Blob([buf], { type: "model/stl" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const stlHeadBtn = document.querySelector("#stl-head");
const stlHubBtn = document.querySelector("#stl-hub");
if (stlHeadBtn) {
  stlHeadBtn.addEventListener("click", () => {
    const mesh = new THREE.Mesh(foxMesh(along(state.a, state.b, state.step, state.n)), vaseMat);
    downloadStl(`ring-head-step-${state.step + 1}.stl`, mesh);
    mesh.geometry.dispose();
  });
}
if (stlHubBtn) {
  stlHubBtn.addEventListener("click", () => {
    const pack = new THREE.Group();
    pack.add(fixed, drive, outer);
    const yd = drive.rotation.y;
    const yo = outer.rotation.y;
    drive.rotation.y = 0;
    outer.rotation.y = 0;
    downloadStl("ring-skeleton.stl", pack);
    drive.rotation.y = yd;
    outer.rotation.y = yo;
    scene.add(fixed, drive, outer);
  });
}

function tick() {
  if (state.preview === "circle") {
    if (!drag.on) drive.rotation.y += 0.014;
    const { inZ, outZ } = hubSize(state.blockOut);
    const pin = outer.getObjectByName("pin");
    if (pin) {
      const want = state.pin === "drive" ? inZ : outZ;
      pin.position.z += (want - pin.position.z) * 0.2;
    }
    if (state.pin === "drive") {
      outer.rotation.y = drive.rotation.y;
      foxes.rotation.y = drive.rotation.y;
    } else {
      foxes.rotation.y = outer.rotation.y;
    }
  }
  placeCam();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
