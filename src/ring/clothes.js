import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const URL = "/models/flagellar-motor-hook/flagellar-motor-hook-surface.glb";
const MINI_OD = 80;
/** From the top of 7CGO: skip the hook cap, take L-brim + P rings — the repeating circle in the photo. */
const FROM_TOP = 0.055;
const TO_TOP = 0.26;

function firstMesh(root) {
  let found = null;
  root.updateWorldMatrix(true, true);
  root.traverse((obj) => {
    if (!found && obj.isMesh && obj.geometry) found = obj;
  });
  return found;
}

function longestAxis(size) {
  if (size.x >= size.y && size.x >= size.z) return "x";
  if (size.y >= size.x && size.y >= size.z) return "y";
  return "z";
}

function bakeStand(geometry) {
  geometry.computeBoundingBox();
  const size = new THREE.Vector3();
  geometry.boundingBox.getSize(size);
  const axis = longestAxis(size);
  if (axis === "z") geometry.rotateX(-Math.PI / 2);
  else if (axis === "x") geometry.rotateZ(Math.PI / 2);
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const sx = bb.max.x - bb.min.x;
  const sz = bb.max.z - bb.min.z;
  const s = MINI_OD / Math.max(sx, sz);
  geometry.scale(s, s, s);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  geometry.computeBoundingBox();
}

function sliceY(geometry, y0, y1) {
  const src = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = src.attributes.position;
  const kept = [];
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    if (y < y0 || y > y1) continue;
    for (let k = 0; k < 3; k += 1) {
      kept.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(kept, 3));
  out.computeVertexNormals();
  return out;
}

function clothesMat() {
  return new THREE.MeshStandardMaterial({
    color: 0xf0e6d6,
    roughness: 0.48,
    metalness: 0,
    side: THREE.DoubleSide,
  });
}

/**
 * Clothes from the original 7CGO mesh — the L/P repeating ring in the photo.
 * Not a made-up blob. Scaled to Mini millimetres, Y up.
 */
export async function loadBand() {
  const gltf = await new GLTFLoader().loadAsync(URL);
  const src = firstMesh(gltf.scene);
  if (!src) throw new Error("no 7CGO mesh");
  const geo = src.geometry.clone();
  geo.applyMatrix4(src.matrixWorld);
  bakeStand(geo);
  const bb = geo.boundingBox;
  const h = bb.max.y - bb.min.y;
  const y1 = bb.max.y - FROM_TOP * h;
  const y0 = bb.max.y - TO_TOP * h;
  const band = sliceY(geo, y0, y1);
  band.computeBoundingBox();
  const mid = (band.boundingBox.min.y + band.boundingBox.max.y) / 2;
  band.translate(0, -mid, 0);
  return { geometry: band, material: clothesMat() };
}

/**
 * One fox head from the scan. The repeating ring, split in three horizontally,
 * reads as stacked skulls — that whole column is one head. One subunit around
 * the ring (~26-fold), facing +Z, sized as a Mini millimetre part.
 */
export function foxHead(band) {
  const src = band.index ? band.toNonIndexed() : band;
  const pos = src.attributes.position;
  const twoPi = Math.PI * 2;
  const span = twoPi / 26;
  const mid = span / 2;
  const kept = [];
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    let a = Math.atan2(cx, cz);
    if (a < 0) a += twoPi;
    if (a >= span) continue;
    for (let k = 0; k < 3; k += 1) {
      const x = pos.getX(i + k);
      const y = pos.getY(i + k);
      const z = pos.getZ(i + k);
      const xr = x * Math.cos(-mid) - z * Math.sin(-mid);
      const zr = x * Math.sin(-mid) + z * Math.cos(-mid);
      kept.push(xr, y, zr);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(kept, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  geo.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.min.z);
  geo.computeBoundingBox();
  const size = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  const s = 16 / Math.max(size.x, size.y, size.z, 0.001);
  geo.scale(s, s, s);
  geo.computeBoundingBox();
  return geo;
}
