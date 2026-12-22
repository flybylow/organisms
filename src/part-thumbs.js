// Small GLB stills for the Parts cards. One off-screen renderer, one job at a time.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const ANGSTROM_PER_UM = 10_000;
const SIZE = 192;
const cache = new Map();
const waiting = new Map();
const queue = [];
let busy = false;

const canvas = document.createElement("canvas");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: "low-power",
});
renderer.setSize(SIZE, SIZE, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x141210, 1);

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight("#f4efe4", "#3a2a22", 1.15));
const key = new THREE.DirectionalLight("#fff6e8", 2.1);
key.position.set(24, 32, 18);
scene.add(key);
const fill = new THREE.DirectionalLight("#9eb4c8", 0.7);
fill.position.set(-22, 8, -16);
scene.add(fill);

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);
const loader = new GLTFLoader();
const paint = new THREE.MeshStandardMaterial({ color: "#e4e0d6", roughness: 0.42, metalness: 0.04 });

function frame(root) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  const radius = size.length() / 2 || 1;
  const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2)) * 1.18;
  camera.position.set(dist * 0.7, dist * 0.26, dist);
  camera.lookAt(0, 0, 0);
  camera.near = Math.max(0.05, dist / 500);
  camera.far = dist * 20;
  camera.updateProjectionMatrix();
}

function stage(root, model) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (model.units === "micrometre") {
    root.scale.multiplyScalar(ANGSTROM_PER_UM);
    root.updateMatrixWorld(true);
  } else if (model.typicalLongestUm) {
    const longest = Math.max(size.x, size.y, size.z) || 1;
    root.scale.multiplyScalar((model.typicalLongestUm * ANGSTROM_PER_UM) / longest);
    root.updateMatrixWorld(true);
  }
  if (model.color && !model.keepMaterials) {
    paint.color.set(model.color);
    paint.roughness = model.roughness ?? 0.42;
  }
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (!model.keepMaterials) child.material = paint;
    child.castShadow = false;
    child.receiveShadow = false;
  });
  frame(root);
}

function renderOne(model) {
  return new Promise((resolve, reject) => {
    loader.load(
      model.url,
      (gltf) => {
        const root = gltf.scene;
        scene.add(root);
        try {
          stage(root, model);
          renderer.render(scene, camera);
          resolve(canvas.toDataURL("image/jpeg", 0.74));
        } catch (error) {
          reject(error);
        } finally {
          scene.remove(root);
          root.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
          });
        }
      },
      undefined,
      reject,
    );
  });
}

async function pump() {
  if (busy) return;
  const model = queue.shift();
  if (!model) return;
  busy = true;
  try {
    const data = await renderOne(model);
    cache.set(model.url, data);
    for (const el of waiting.get(model.url) || []) {
      if (el.isConnected) el.style.backgroundImage = `url("${data}")`;
    }
  } catch (error) {
    console.warn("part thumb failed", model.url, error);
  }
  waiting.delete(model.url);
  busy = false;
  pump();
}

export function fillPartShot(el, model) {
  const cached = cache.get(model.url);
  if (cached) {
    el.style.backgroundImage = `url("${cached}")`;
    return;
  }
  let set = waiting.get(model.url);
  if (!set) {
    set = new Set();
    waiting.set(model.url, set);
    queue.push(model);
  }
  set.add(el);
  pump();
}
