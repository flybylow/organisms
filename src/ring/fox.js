import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { PEG_CLR, SOCKET } from "./knuckle.js";

function mix(a, b, t) {
  return a + (b - a) * t;
}

/** Smooth union — one volume, not two meshes stacked. */
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sdSphere(x, y, z, r) {
  return Math.hypot(x, y, z) - r;
}

function sdBox(x, y, z, bx, by, bz) {
  const qx = Math.abs(x) - bx;
  const qy = Math.abs(y) - by;
  const qz = Math.abs(z) - bz;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
}

function sdRotBox(x, y, z, ang, bx, by, bz) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return sdBox(x * c - z * s, y, x * s + z * c, bx, by, bz);
}

/**
 * Peg on local −Z, on the hole axis. Real box, not a voxel, so it fits
 * the socket: shorter than the hole, clearance on X and Y.
 */
export const PEG = {
  x: SOCKET.x - PEG_CLR,
  y: SOCKET.y - PEG_CLR,
  z1: -1.85,
  z0: -1.85 - (SOCKET.depth - 0.2),
};

const RES = 26;
const WORLD = 11;
let cuber;

function cubist() {
  if (!cuber) {
    cuber = new MarchingCubes(RES, new THREE.MeshBasicMaterial(), false, false, 90000);
    cuber.isolation = 0;
  }
  return cuber;
}

function voxelize(sdf) {
  const mc = cubist();
  const n = mc.size;
  const half = mc.halfsize;
  mc.reset();
  for (let z = 0; z < n; z += 1) {
    const wz = ((z - half) / half) * WORLD;
    for (let y = 0; y < n; y += 1) {
      const wy = ((y - half) / half) * WORLD;
      for (let x = 0; x < n; x += 1) {
        const wx = ((x - half) / half) * WORLD;
        mc.setCell(x, y, z, sdf(wx, wy, wz));
      }
    }
  }
  mc.update();
  const count = mc.count;
  const pos = mc.geometry.getAttribute("position").array.slice(0, count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.scale(WORLD, WORLD, WORLD);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

function pegGeometry() {
  const len = PEG.z1 - PEG.z0;
  const geo = new THREE.BoxGeometry(PEG.x * 2, PEG.y * 2, len);
  geo.translate(0, 0, PEG.z1 - len / 2);
  geo.deleteAttribute("uv");
  return geo;
}

/** How far the crossed sheets reach toward the neighbours. */
export function sideReach(g) {
  return mix(3.3, 5.7, g.snout);
}

/**
 * FlgH reading. Start is the free subunit: a short body and a loose outer loop.
 * Reach and Lean grow the oblique arrow. S1 leans inward and toward the prior
 * subunits. S2 leans outward and toward the next. Node roughens the skin.
 * Peg is a separate printable box on the hole axis.
 */
export function foxMesh(g, opts = {}) {
  const reach = g.snout;
  const lean = g.ears;
  const lumps = g.lumps;

  const body = voxelize((x, y, z) => {
    const n =
      Math.sin(x * 0.9 + y * 0.55 + z * 0.4) * 0.45 +
      Math.sin(x * 0.35 - y * 0.8 + z * 0.62) * 0.4 +
      Math.sin(x * 1.4 + y * 0.25 - z * 0.95) * 0.28 +
      Math.sin(x * 2.1 - y * 1.3 + z * 1.6) * 0.16;
    const half = sideReach(g);
    const tilt = mix(0.28, 0.95, lean);
    const s1Len = mix(2.4, half + 0.4, reach);
    const s2Len = mix(1.8, half * 0.72, reach);
    const bodyBox = sdBox(x, y, z, mix(1.7, 1.35, reach), mix(2.6, 3.1, reach), mix(1.8, 1.45, reach));
    const s1 = sdRotBox(x + mix(0.3, 1.35, reach), y, z + mix(0.05, 0.35, lean), tilt * 0.55, 0.95, 3.35, s1Len);
    const s2 = sdRotBox(x - mix(0.25, 1.2, reach), y, z - mix(0.05, 0.4, lean), -tilt * 0.55, 1.05, 2.55, s2Len);
    const loop = sdSphere(x + 0.4, y - 2.6, z - 1.6, mix(1.2, 0.55, reach));
    let d = smin(bodyBox, s1, 0.42);
    d = smin(d, s2, 0.4);
    d = smin(d, loop, 0.38);
    d += (0.08 + lumps * 0.7) * n;
    return d;
  });

  if (opts.peg === false) {
    body.computeVertexNormals();
    body.computeBoundingBox();
    return body;
  }

  const peg = pegGeometry();
  const geo = mergeGeometries(
    [body, peg].map((p) => (p.index ? p.toNonIndexed() : p)),
    false,
  );
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}
