import * as THREE from "three";
import { loadClothes } from "./clothes.js";
import { makeBone, makeInnerRing } from "./knuckle.js";

const canvas = document.querySelector("#view");
const nEl = document.querySelector("#n");
const nestEl = document.querySelector("#nest");
const lookBtns = {
  skeleton: document.querySelector("#look-skeleton"),
  both: document.querySelector("#look-both"),
  skin: document.querySelector("#look-skin"),
};

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x161412, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x161412, 160, 300);

const camera = new THREE.PerspectiveCamera(32, 1, 1, 400);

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
});
const hubMat = new THREE.MeshStandardMaterial({
  color: 0xc9bfb2,
  roughness: 0.5,
  metalness: 0.03,
});
const axleMat = new THREE.MeshStandardMaterial({
  color: 0xb8bcc0,
  roughness: 0.28,
  metalness: 0.85,
});

const skeleton = new THREE.Group();
const bones = new THREE.Group();
const skin = new THREE.Group();
skeleton.add(makeInnerRing(hubMat, axleMat), bones);
scene.add(skeleton, skin);

const state = { n: 16, nest: 0.28, look: "both" };

function applyLook() {
  skeleton.visible = state.look !== "skin";
  skin.visible = state.look !== "skeleton";
  for (const [name, btn] of Object.entries(lookBtns)) {
    btn.setAttribute("aria-pressed", String(state.look === name));
  }
}

function read() {
  state.n = Number(nEl.value);
  state.nest = Number(nestEl.value);
  document.querySelector("#n-read").textContent = String(state.n);
  document.querySelector("#nest-read").textContent = state.nest.toFixed(2);
  applyLook();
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

function build() {
  clear(bones);
  const { n, nest } = state;
  for (let i = 0; i < n; i += 1) {
    const bone = makeBone(boneMat, { n, nest });
    bone.rotation.y = (i / n) * Math.PI * 2;
    bones.add(bone);
  }
  applyLook();
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}

const drag = { on: false, x: 0, y: 0, az: 0.95, el: 0.38, dist: 210 };
function placeCam() {
  const { az, el, dist } = drag;
  camera.position.set(
    Math.cos(el) * Math.sin(az) * dist,
    Math.sin(el) * dist * 0.9 + 2,
    Math.cos(el) * Math.cos(az) * dist,
  );
  camera.lookAt(0, 0, 0);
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
  drag.el = THREE.MathUtils.clamp(drag.el + (e.clientY - drag.y) * 0.004, -0.15, 1.15);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    drag.dist = THREE.MathUtils.clamp(drag.dist + e.deltaY * 0.08, 70, 280);
  },
  { passive: false },
);

for (const el of [nEl, nestEl]) {
  el.addEventListener("input", () => {
    read();
    build();
  });
}

for (const [name, btn] of Object.entries(lookBtns)) {
  btn.addEventListener("click", () => {
    state.look = name;
    applyLook();
  });
}

read();
build();
placeCam();
resize();
window.addEventListener("resize", resize);

loadClothes()
  .then((mesh) => {
    skin.add(mesh);
    applyLook();
  })
  .catch((err) => {
    console.warn("7CGO skin failed", err);
  });

function tick() {
  if (!drag.on) drag.az += 0.0022;
  placeCam();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
